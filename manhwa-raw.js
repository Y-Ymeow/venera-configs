class ManhwaRawSource extends ComicSource {
  // Required metadata
  name = "Manhwa-raw";
  key = "manhwa_raw";
  version = "1.0.2";
  minAppVersion = "1.0.0";
  url =
    "https://gh-proxy.com/https://raw.githubusercontent.com/Y-Ymeow/venera-configs/main/manhwa-raw.js";

  baseUrl = "https://manhwa-raw.com";

  // Cloudflare 验证交给 App 内建机制：命中 403 / cf-mitigated=challenge 时
  // App 会弹出子 WebView 完成验证，并把 cf_clearance 与配套 UA 存进 cookie jar，
  // 后续请求自动带上。这里不要再写死 Cookie / User-Agent，否则会和 App 冲突。
  account = {
    // 可选：在源设置页点「使用 WebView 登录」可提前完成验证
    loginWithWebview: {
      url: "https://manhwa-raw.com/",
      checkStatus: (url, title) => {
        const u = String(url || "");
        const t = String(title || "");
        if (u.indexOf("manhwa-raw.com") < 0) return false;
        if (
          /just a moment|cloudflare|challenge|attention required/i.test(t)
        ) return false;
        return t.length > 0;
      },
    },
  };

  getHeaders(referer) {
    // UA / Cookie 由 App 的 CookieJar + CloudflareInterceptor 自动注入
    return {
      "Accept-Language": "en-US,en;q=0.9",
      Referer: referer || this.baseUrl + "/",
    };
  }

  async fetchBody(url) {
    const res = await Network.get(url, this.getHeaders());
    if (!res) throw new Error("无响应");
    // CF 挑战由 App 拦截并弹出 WebView，错误要原样抛出，不能在这里吞掉
    if (res.status !== 200) throw new Error(`请求失败：HTTP ${res.status}`);
    return String(res.body);
  }

  async fetchHtml(url) {
    const body = await this.fetchBody(url);
    return new HtmlDocument(body);
  }

  textOf(el) {
    return el && el.text ? String(el.text).trim() : "";
  }

  parseComic(item) {
    const a = item.querySelector(".item-thumb a") || item.querySelector("a");
    if (!a || !a.attributes) return null;
    const href = a.attributes["href"] || "";
    const m = href.match(/manhwa-raw\.com(\/[^?#]*)/);
    if (!m) return null;
    const img = item.querySelector(".item-thumb img") || item.querySelector("img");
    let cover = "";
    if (img && img.attributes) {
      cover =
        img.attributes["data-lzl-src"] ||
        img.attributes["data-src"] ||
        img.attributes["src"] ||
        "";
    }
    if (cover.indexOf("//") === 0) cover = "https:" + cover;
    else if (cover.indexOf("/") === 0) cover = this.baseUrl + cover;
    const titleEl = item.querySelector(".post-title a");
    return new Comic({
      id: m[1],
      title: titleEl ? this.textOf(titleEl) : a.attributes["title"] || "未知标题",
      cover,
    });
  }

  hasNextPage(doc) {
    return !!doc.querySelector(".wp-pagenavi a.nextpostslink");
  }

  // 站点没有总页数，只有「下一页」；有下一页就说明 maxPage 至少是当前页 + 1
  maxPageFor(doc, page) {
    return page + (this.hasNextPage(doc) ? 1 : 0);
  }

  explore = [
    {
      type: "multiPageComicList",
      title: "Manhwa-raw",
      load: async (page) => {
        const p = Math.max(1, page || 1);
        const doc = await this.fetchHtml(
          p === 1 ? `${this.baseUrl}/` : `${this.baseUrl}/page/${p}/`,
        );
        const comics = (doc.querySelectorAll(".page-listing-item .page-item-detail") || [])
          .map((item) => this.parseComic(item))
          .filter(Boolean);
        return { comics, maxPage: this.maxPageFor(doc, p) };
      },
    },
  ];

  category = {
    title: "Manhwa-raw",
    parts: [
      {
        name: "排序",
        type: "fixed",
        categories: ["默认", "最新", "热门", "评分"],
        categoryParams: ["", "?m_orderby=latest", "?m_orderby=views", "?m_orderby=rating"],
        itemType: "category",
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      const p = Math.max(1, page || 1);
      const suffix = param || "";
      const url = p === 1
        ? `${this.baseUrl}/${suffix}`
        : `${this.baseUrl}/page/${p}/${suffix}`;
      const doc = await this.fetchHtml(url);
      const comics = (doc.querySelectorAll(".page-listing-item .page-item-detail") || [])
        .map((item) => this.parseComic(item))
        .filter(Boolean);
      return { comics, maxPage: this.maxPageFor(doc, p) };
    },
    optionList: [],
  };

  // 站点搜索：/?s= 返回 410，真实路径 /search/<token>/<slug>/
  async searchToken() {
    if (this._searchToken) return this._searchToken;
    try {
      const body = await this.fetchBody(this.baseUrl + "/");
      const m = body.match(/name="mbk_token"\s+value="([^"]+)"/);
      if (m) this._searchToken = m[1];
    } catch (e) {}
    return this._searchToken || "270f5e9d";
  }

  search = {
    load: async (query, options, page) => {
      if (!query || query.length < 2) throw new Error("请至少输入两个字符");
      const slug = String(query)
        .toLowerCase()
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (!slug) return { comics: [], maxPage: 1 };
      const token = await this.searchToken();
      const p = Math.max(1, page || 1);
      const url = `${this.baseUrl}/search/${token}/${slug}/${p > 1 ? `page/${p}/` : ""}`;
      const doc = await this.fetchHtml(url);
      const comics = (doc.querySelectorAll(".page-listing-item .page-item-detail") || [])
        .map((item) => this.parseComic(item))
        .filter(Boolean);
      return { comics, maxPage: this.maxPageFor(doc, p) };
    },
  };

  comic = {
    loadInfo: async (comicId) => {
      const doc = await this.fetchHtml(this.baseUrl + comicId);

      const h1 = doc.querySelector("#manga-title h1") || doc.querySelector(".post-title h1") || doc.querySelector("h1");
      let title = this.textOf(h1);
      const badge = h1 && h1.querySelector ? h1.querySelector(".manga-title-badges") : null;
      if (badge) {
        const badgeText = this.textOf(badge);
        if (badgeText && title.indexOf(badgeText) === 0) {
          title = title.slice(badgeText.length).trim();
        }
      }
      title = title
        .replace(/\s+/g, " ")
        .replace(/\s*(?:>>|&gt;&gt;)\s*[A-Za-z]+\s*;?\s*$/, "")
        .replace(/^(?:(?:New|UP|HOT|18\+)\s+)+/i, "")
        .trim();

      const coverEl = doc.querySelector(".summary_image img");
      let cover = "";
      if (coverEl && coverEl.attributes) {
        cover =
          coverEl.attributes["src"] ||
          coverEl.attributes["data-src"] ||
          coverEl.attributes["data-lzl-src"] ||
          "";
      }
      if (cover.indexOf("//") === 0) cover = "https:" + cover;
      else if (cover.indexOf("/") === 0) cover = this.baseUrl + cover;

      const desc = this.textOf(doc.querySelector(".summary-container"));
      const authors = (doc.querySelectorAll(".author-content a") || [])
        .map((el) => this.textOf(el))
        .filter(Boolean);
      const artists = (doc.querySelectorAll(".artist-content a") || [])
        .map((el) => this.textOf(el))
        .filter(Boolean);
      const allAuthors = authors.concat(artists.filter((a) => authors.indexOf(a) < 0));
      const genres = (doc.querySelectorAll(".genres-content a") || [])
        .map((el) => this.textOf(el))
        .filter(Boolean);
      const tagList = (doc.querySelectorAll(".tags-content a") || [])
        .map((el) => this.textOf(el))
        .filter(Boolean);

      const fieldValue = (label) => {
        const items = doc.querySelectorAll(".post-content_item") || [];
        for (const item of items) {
          const heading = item.querySelector("h5");
          if (this.textOf(heading).toLowerCase().indexOf(label) >= 0) {
            return this.textOf(item.querySelector(".summary-content"));
          }
        }
        return "";
      };
      const status = fieldValue("status");
      const type = fieldValue("type");

      // 站点章节列表是最新在前，这里反过来变成从第 1 话开始
      const chapterList = [];
      let updateTime = "";
      for (const a of doc.querySelectorAll(".listing-chapters_wrap li.wp-manga-chapter a") || []) {
        const href = a.attributes ? a.attributes["href"] || "" : "";
        const m = href.match(/manhwa-raw\.com(\/[^?#]*)/);
        if (!m) continue;
        const h4 = a.querySelector("h4");
        const name = this.textOf(h4) || this.textOf(a);
        if (!name) continue;
        chapterList.push([m[1], name]);
        if (!updateTime) {
          let node = a.parentNode;
          for (let d = 0; d < 4 && node; d++) {
            const date = node.querySelector ? node.querySelector(".chapter-release-date") : null;
            const dateText = this.textOf(date);
            if (dateText) {
              updateTime = dateText;
              break;
            }
            node = node.parentNode;
          }
        }
      }
      const chapters = {};
      for (const [id, name] of chapterList.reverse()) {
        chapters[id] = name;
      }

      const tags = {};
      if (allAuthors.length) tags["作者"] = allAuthors;
      if (genres.length) tags["分类"] = genres;
      if (tagList.length) tags["标签"] = tagList;
      if (status) tags["状态"] = [status];
      if (type) tags["类型"] = [type];

      return new ComicDetails({
        title: title || "未知标题",
        author: allAuthors.join(", ") || "未知作者",
        description: desc,
        cover,
        tags,
        chapters,
        updateTime,
      });
    },

    // 章节页图片被站点用随机类名/随机属性名 + SHA-256 派生密钥 + base64 隐藏
    loadEp: async (comicId, chapterId) => {
      let path = String(chapterId);
      if (path.indexOf("/") !== 0) path = "/" + path;
      const body = await this.fetchBody(this.baseUrl + path);
      if (body.indexOf("Welcome to the reader") >= 0) {
        throw new Error("阅读验证失效，请重新打开章节");
      }

      let images = this.decodeProtectedImages(body);
      if (!images.length) {
        // 兼容旧版 data-motuhora / data-wafujeg 格式
        const decode = this.newFragmentDecoder(body);
        const re = /data-motuhora="([^"]*)"\s+data-wafujeg="([^"]*)"/g;
        let m;
        while ((m = re.exec(body))) {
          try {
            const o = JSON.parse(decode(m[1] + m[2]));
            const im = String(o.t || "").match(/src="([^"]+)"/);
            if (im) images.push(im[1].trim());
          } catch (e) {}
        }
      }
      if (!images.length) throw new Error("未找到章节图片");
      return { images };
    },

    onImageLoad: (url) => ({
      url,
      headers: {
        // 图片域同样交给 App 的 cookie jar / CF 拦截器处理
        Referer: this.baseUrl + "/",
      },
    }),
  };

  // SHA-256，返回 32 字节二进制字符串（与站点脚本一致）
  sha256(A) {
    const X = [];
    const W = [];
    let O = 0;
    let Z = 2;
    const F = (t) => ((t - Math.floor(t)) * 4294967296) | 0;
    for (; O < 64; Z++) {
      let prime = true;
      for (let a = 2; a * a <= Z; a++) {
        if (Z % a < 1) {
          prime = false;
          break;
        }
      }
      if (prime) {
        if (O < 8) W[O] = F(Math.sqrt(Z));
        X[O++] = F(Math.pow(Z, 1 / 3));
      }
    }
    const z = W.slice();
    const c = [];
    const R = A.length * 8;
    let J, G, E, M, S;
    let p = "";
    const f = (r, I) => (r >>> I) | (r << (32 - I));
    A += "\x80";
    while (A.length % 64 - 56) A += "\x00";
    A += "\x00\x00\x00\x00" +
      String.fromCharCode((R >>> 24) & 255, (R >>> 16) & 255, (R >>> 8) & 255, R & 255);
    for (J = 0; J < A.length; J += 64) {
      E = z.slice();
      for (G = 0; G < 64; G++) {
        if (G < 16) {
          c[G] =
            (A.charCodeAt(J + 4 * G) << 24) |
            (A.charCodeAt(J + 4 * G + 1) << 16) |
            (A.charCodeAt(J + 4 * G + 2) << 8) |
            A.charCodeAt(J + 4 * G + 3);
        } else {
          M = c[G - 15];
          S = c[G - 2];
          c[G] =
            (c[G - 16] +
              (f(M, 7) ^ f(M, 18) ^ (M >>> 3)) +
              c[G - 7] +
              (f(S, 17) ^ f(S, 19) ^ (S >>> 10))) |
            0;
        }
        M =
          (E[7] +
            (f(E[4], 6) ^ f(E[4], 11) ^ f(E[4], 25)) +
            (E[4] & E[5] ^ ~E[4] & E[6]) +
            X[G] +
            c[G]) |
          0;
        S =
          ((f(E[0], 2) ^ f(E[0], 13) ^ f(E[0], 22)) +
            (E[0] & E[1] ^ E[0] & E[2] ^ E[1] & E[2])) |
          0;
        E = [M + S | 0].concat(E);
        E[4] = E[4] + M | 0;
        E.pop();
      }
      for (G = 0; G < 8; G++) z[G] = z[G] + E[G] | 0;
    }
    for (J = 0; J < 8; J++) {
      p += String.fromCharCode(
        (z[J] >>> 24) & 255,
        (z[J] >>> 16) & 255,
        (z[J] >>> 8) & 255,
        z[J] & 255,
      );
    }
    return p;
  }

  decodeWithKey(cipher, makeKeystream, rotation) {
    let C = String(cipher).split("-").join("+").split("_").join("/");
    while (C.length % 4) C += "=";
    let b = atob(C);
    const y = b.length;
    if (!y) return "";
    if (rotation) {
      const Q = rotation % y;
      if (Q) b = b.substr(y - Q) + b.substr(0, y - Q);
    }
    let keystream = "";
    for (let T = 0; keystream.length < y; T++) {
      keystream += makeKeystream(T);
    }
    let e = "";
    for (let T = 0; T < y; T++) {
      e += String.fromCharCode(b.charCodeAt(T) ^ keystream.charCodeAt(T));
    }
    return decodeURIComponent(escape(e));
  }

  // 新版章节页：每次随机类名、随机属性名、随机密钥。
  // 从内联脚本里收集候选密钥并尝试解密，成功后再解全部图片片段。
  decodeProtectedImages(body) {
    const scriptRe = /<script[^>]*>([\s\S]*?)<\/script>/gi;
    let script = null;
    let attr = null;
    let sm;
    while ((sm = scriptRe.exec(body))) {
      const s = sm[1];
      if (s.indexOf("atob") < 0 || s.indexOf("JSON.parse") < 0) continue;
      const am = s.match(/querySelectorAll\(\s*["']\[([A-Za-z0-9_-]+)\]["']\s*\)/);
      if (!am || am[1].indexOf("data-") !== 0) continue;
      script = s;
      attr = am[1];
      break;
    }
    if (!script) return [];

    const attrs = [];
    const re = new RegExp(attr + '\\s*=\\s*"([^"]*)"', "g");
    let m;
    while ((m = re.exec(body))) attrs.push(m[1]);
    if (!attrs.length) return [];

    const keys = [];
    const seen = {};
    const addKey = (k) => {
      if (k && !seen[k] && k.length >= 8) {
        seen[k] = 1;
        keys.push(k);
      }
    };
    const nibble = (s) => {
      let out = "";
      for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        const v = ((code < 58 ? code - 48 : code - 87) + 9) & 15;
        out += String.fromCharCode(v < 10 ? v + 48 : v + 87);
      }
      return out;
    };
    const hex36 = (s) => {
      const v = parseInt(s, 36);
      return isNaN(v) ? "" : v.toString(16).slice(1);
    };
    const arrRe = /(?:var|let|const)\s+[\w$]+\s*=\s*\[((?:\s*["'][^"']*["']\s*,?)+)\]/g;
    let am2;
    while ((am2 = arrRe.exec(script))) {
      const parts = (am2[1].match(/["'][^"']*["']/g) || []).map((x) => x.slice(1, -1));
      if (!parts.length) continue;
      const transforms = [(s) => s, nibble, hex36];
      for (const tr of transforms) {
        const vals = parts.map(tr);
        const cands = [vals.join("")];
        if (vals.length > 3) cands.push(vals.slice(0, 3).join(""));
        if (vals.length > 2) cands.push(vals.slice(2).join(""));
        for (const c of cands) addKey(c);
      }
    }
    if (!keys.length) return [];

    const rotMatch = script.match(/\(0x([0-9a-fA-F]+)\)\s*%\s*b/) || script.match(/\((\d+)\)\s*%\s*b/);
    const rot = rotMatch
      ? parseInt(rotMatch[1], rotMatch[0].indexOf("0x") >= 0 ? 16 : 10)
      : 0;
    const rotations = rot ? [rot, 0] : [0];

    let decoder = null;
    for (const key of keys) {
      for (const order of [0, 1]) {
        const makeKs = order === 0
          ? (block) => this.sha256(key + ":" + block)
          : (block) => this.sha256(block + ":" + key);
        for (const r of rotations) {
          let text;
          try {
            text = this.decodeWithKey(attrs[0], makeKs, r);
          } catch (e) {
            continue;
          }
          if (text.indexOf('"t"') < 0) continue;
          try {
            const o = JSON.parse(text);
            if (o && typeof o.t === "string") {
              decoder = (c) => this.decodeWithKey(c, makeKs, r);
              break;
            }
          } catch (e) {}
        }
        if (decoder) break;
      }
      if (decoder) break;
    }
    if (!decoder) return [];

    const images = [];
    for (const value of attrs) {
      try {
        const o = JSON.parse(decoder(value));
        if (!o || typeof o.t !== "string" || o.d) continue;
        const im = o.t.match(/src\s*=\s*["']\s*([^"']+?)\s*["']/i);
        if (im) images.push(im[1]);
      } catch (e) {}
    }
    return images;
  }

  // 旧版站点章节页的内联解码器：SHA-256 派生 XOR 密钥 + base64
  newFragmentDecoder(body) {
    let h = ["c54620a5", "8c7896e4", "f5b4ff1dc1693a0b6e", "2df", "a4c72f84bf"];
    let rot = 50;
    const hi = body.indexOf("_epiwug");
    if (hi >= 0) {
      const hm = body.slice(hi).match(/h=\[([^\]]+)\]/);
      if (hm) {
        const parts = hm[1].match(/"[^"]*"/g);
        if (parts && parts.length >= 5) h = parts.map((s) => s.slice(1, -1));
      }
      const rm = body.slice(hi).match(/\((\d+)\)%y/);
      if (rm) rot = parseInt(rm[1], 10);
    }

    const K = h[3] + h[4] + h[2];
    const u = "~";
    let keystream = "";
    return (C) => {
      C = String(C).split("-").join("+").split("_").join("/");
      while (C.length % 4) C += "=";
      let b = atob(C);
      const y = b.length;
      if (y) {
        const Q = rot % y;
        b = b.substr(y - Q) + b.substr(0, y - Q);
      }
      for (let T = keystream.length >> 5; keystream.length < y; T++) {
        keystream += this.sha256([K, u, T].join(""));
      }
      let e = "";
      for (let T = 0; T < y; T++) {
        e += String.fromCharCode(b.charCodeAt(T) ^ keystream.charCodeAt(T));
      }
      return e;
    };
  }
}
