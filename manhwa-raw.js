class ManhwaRawSource extends ComicSource {
  // Required metadata
  name = "Manhwa-raw";
  key = "manhwa_raw";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url =
    "https://gh-proxy.com/https://raw.githubusercontent.com/Y-Ymeow/venera-configs/main/manhwa-raw.js";

  baseUrl = "https://manhwa-raw.com";

  // 与浏览器指纹配套的 Cookie / UA。cf_clearance 与 UA 必须匹配，
  // 失效后在这里重新粘贴即可（浏览器 DevTools → Network → 请求头）。
  defaultCookie =
    "mpo_jsok=1797254059.6d0db8951acddbbf471860b6daef3a10; cf_clearance=CgXXQPA8JUE0gAq1EacGe30om-Y6v4Q9TCU1caaRTPlsz062wD8u0GZr-KWni8wh9LdRk_65Q-P_yfUeC9Rkb-j1d2cp3ZIlIFgrDEC35kAwoYgeBI0sqxdfIuGoSYLPE-q2c7xy6vd9wAf-SpD8mUgM_q-wltfyhiEV9hZSUrcJfbIAkK45oftHYOuFqWz5qZ1HwqngCrPITjiXGtszRD_fbTvYRIamveURk89HdW2pk2RLAySKdbkjV_5eANxDfkNC-lVD3u_ZzvIqrsJ7hYt4rBdyIrK3BDCgensE7-3NEHdclueYScozrU6WEHLFiaL6bMscPM-ROxZEhI-bt2SldQa5ZbiVkvLoKsrYke0kVpLOq-fdsQ-Saf-9d17_hbFKd77ydgEhInl-xv_k7JkHZLP9uVqEOb_f2_QbpT6TUgRLW7Xb33CIU-KSNdlVZxGNjBk65Um91_13m1PEGXqhu_UjvALCrDZWVk4wTO2XNkruwKurWchu_HiSx8WGqcTJjF1SPnOKoA68ZmAE-84MZtt4aRAY473E-ySRFevMjC5gXTbCjNlZTMIbr6LQbLSziE6ZSGLjoOeAcsqwkjCMzMU0qdy5gvVh0cn1cq9k0EDp4hOJnFS0ssP7eImJhQx0Ct3bdV0_nmfOairEt8VS3hGYVrsEJ-eH7DfrqX7oYqTn7_Zmy6E3VZ5YPsUVerwTOVs4uqouypbbAmc1QUfcI_kbOfz1aF-FR2aXT-A_iyL6JsfwPGzocHdMeOBZ_sKNsXzonSLrLM32PHmKMgmXU9YhTqJocb78HnaAYoiy1rinPkUfRA9BYGmOElAld8IPrwMXu9kZrhght_8CWPBa1j3yB8gim0A_YqdjypruPpQ3nSSY2UeD_uZFNgjCvebjKCLBFX5C_ICnxFJhLiNW9h74tEfK0qX3ez07UHJGj_Uv5_G3yevvQTm1-akdyvd4sA; _b45e158a77=1; __Host-mpo_chapter_welcome=3.1797383672.8c44b042f4d5f0f591a93d9e929ac00f8c7434e500f4da246761265618ff962f; _c3e313af79=30153e5ad3e4eddee6a6f161ebae6e29.1; 1502d0385a1c27745440=[object Promise]";
  defaultUA =
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0";

  settings = {
    cookie: { title: "Cookie（失效时更新）", type: "input", default: "" },
    userAgent: { title: "User-Agent", type: "input", default: "" },
  };

  init() {
    this.applyCookies();
  }

  cookieValue() {
    return this.loadSetting("cookie") || this.defaultCookie;
  }

  uaValue() {
    return this.loadSetting("userAgent") || this.defaultUA;
  }

  // 主站与图片域名都要带 Cookie（图片走 zhi*.mrawb.cyou）
  applyCookies() {
    const sig = this.cookieValue() + "|" + this.uaValue();
    if (this._cookieSig === sig) return;
    this._cookieSig = sig;
    const parse = () =>
      this.cookieValue()
        .split(";")
        .map((part) => {
          const i = part.indexOf("=");
          if (i <= 0) return null;
          return {
            name: part.slice(0, i).trim(),
            value: part.slice(i + 1).trim(),
          };
        })
        .filter(Boolean);
    const pairs = parse();
    for (const [url, domain] of [
      [this.baseUrl, "manhwa-raw.com"],
      ["https://mrawb.cyou", "mrawb.cyou"],
    ]) {
      Network.setCookies(
        url,
        pairs.map((p) => new Cookie({ name: p.name, value: p.value, domain })),
      );
    }
  }

  getHeaders(referer) {
    return {
      "User-Agent": this.uaValue(),
      "Accept-Language": "en-US,en;q=0.9",
      Referer: referer || this.baseUrl + "/",
    };
  }

  async fetchBody(url) {
    this.applyCookies();
    const res = await Network.get(url, this.getHeaders());
    if (!res) throw new Error("无响应");
    if (res.status === 403 || String(res.body).indexOf("Just a moment") >= 0) {
      throw new Error("CF 验证失效，请在源设置中更新 Cookie / User-Agent");
    }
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

  // 首页分页只有「下一页」，没有总页数。首次加载时二分探测一次并缓存。
  async getMaxPage() {
    if (this._maxPage) return this._maxPage;
    const hasList = (body) => body.indexOf('class="page-listing-item"') >= 0;
    let lo = 1;
    let hi = 1000;
    try {
      let body = await this.fetchBody(`${this.baseUrl}/page/${hi}/`);
      while (hasList(body) && hi < 4000) {
        hi *= 2;
        body = await this.fetchBody(`${this.baseUrl}/page/${hi}/`);
      }
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        const b = await this.fetchBody(`${this.baseUrl}/page/${mid}/`);
        if (hasList(b)) lo = mid;
        else hi = mid - 1;
      }
      this._maxPage = Math.max(1, lo);
    } catch (e) {
      this._maxPage = 199;
    }
    return this._maxPage;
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
        return { comics, maxPage: await this.getMaxPage() };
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
      return { comics, maxPage: await this.getMaxPage() };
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
      return { comics, maxPage: p + (this.hasNextPage(doc) ? 1 : 0) };
    },
  };

  comic = {
    loadInfo: async (comicId) => {
      const doc = await this.fetchHtml(this.baseUrl + comicId);
      const titleEl = doc.querySelector(".post-title h1");
      let title = this.textOf(titleEl).replace(/\s+/g, " ");
      title = title
        .replace(/\s*(?:>>|&gt;&gt;)\s*[A-Za-z]+\s*;?\s*$/, "")
        .replace(/^(?:(?:New|UP|HOT|18\+)\s+)+/i, "")
        .trim();

      const coverEl = doc.querySelector(".summary_image img");
      let cover = coverEl && coverEl.attributes ? coverEl.attributes["src"] || "" : "";
      if (cover.indexOf("//") === 0) cover = "https:" + cover;

      const desc = this.textOf(doc.querySelector(".summary-container"));
      const authorEl = doc.querySelector(".author-content a");
      const tags = (doc.querySelectorAll(".genres-content a") || [])
        .map((el) => this.textOf(el))
        .filter(Boolean);

      const chapters = new Map();
      let updateTime = "";
      for (const a of doc.querySelectorAll(".listing-chapters_wrap li.wp-manga-chapter a") || []) {
        const href = a.attributes ? a.attributes["href"] || "" : "";
        const m = href.match(/manhwa-raw\.com(\/[^?#]*)/);
        if (!m) continue;
        const h4 = a.querySelector("h4");
        const name = this.textOf(h4) || this.textOf(a);
        if (!name) continue;
        chapters.set(m[1], name);
        if (!updateTime) {
          const li = a.parentNode;
          const date = li && li.querySelector ? li.querySelector(".chapter-release-date") : null;
          if (date) updateTime = this.textOf(date);
        }
      }

      return new ComicDetails({
        title: title || "未知标题",
        author: authorEl ? this.textOf(authorEl) : "未知作者",
        description: desc,
        cover,
        tags: tags.length ? { 标签: tags } : {},
        chapters,
        updateTime,
      });
    },

    // 章节图片地址被站点内联脚本拆成碎片，这里按同一算法还原
    loadEp: async (comicId, chapterId) => {
      const path = String(chapterId).replace(/^\/nkew\//, "/manga/");
      const body = await this.fetchBody(this.baseUrl + path);
      if (body.indexOf("Welcome to the reader") >= 0) {
        throw new Error("阅读验证失效，请在源设置中更新 Cookie");
      }

      const decode = this.newFragmentDecoder(body);
      const images = [];
      const re = /data-motuhora="([^"]*)"\s+data-wafujeg="([^"]*)"/g;
      let m;
      while ((m = re.exec(body))) {
        try {
          const o = JSON.parse(decode(m[1] + m[2]));
          const im = String(o.t || "").match(/src="([^"]+)"/);
          if (im) images.push(im[1].trim());
        } catch (e) {}
      }
      if (!images.length) throw new Error("未找到章节图片");
      return { images };
    },

    onImageLoad: (url) => ({
      url,
      headers: {
        "User-Agent": this.uaValue(),
        Cookie: this.cookieValue(),
        Referer: this.baseUrl + "/",
      },
    }),
  };

  // 复刻站点章节页的内联解码器：SHA-256 派生 XOR 密钥 + base64
  newFragmentDecoder(body) {
    let h = ["c54620a5", "8c7896e4", "f5b4ff1dc1693a0b6e", "2df", "a4c72f84bf2"];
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
    const K = h[3] + h[4] + h[2];
    const u = "~";
    const f = (r, I) => (r >>> I) | (r << (32 - I));
    const cekileb = (A) => {
      const z = W.slice();
      const c = [];
      const R = A.length * 8;
      let J, G, E, M, S;
      let p = "";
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
    };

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
        keystream += cekileb([K, u, T].join(""));
      }
      let e = "";
      for (let T = 0; T < y; T++) {
        e += String.fromCharCode(b.charCodeAt(T) ^ keystream.charCodeAt(T));
      }
      return e;
    };
  }
}
