class WolfComicSource extends ComicSource {
  // Required metadata
  name = "狼漫画（生肉）";
  key = "wolf_comics";
  version = "1.3.3";
  minAppVersion = "1.0.0";
  url =
    "https://gh-proxy.com/https://raw.githubusercontent.com/Y-Ymeow/venera-configs/main/wolf.js";

  // Class properties
  domainNumber = 0;

  // 搜索词需要用 EUC-KR 编码（站点表单按页面 charset 提交），但运行时只有
  // UTF-8 的 TextEncoder。KS X 1001 的 2350 个韩文音节按 Unicode 顺序连续
  // 映射到 0xB0A1..0xC8FE，因此只需 11172 bit 的位图（约 1.4KB）即可编码。
  EUCKR_HANGUL_BITS =
    "yeD/fIgNwMiAFAiIAADJoN54iA3A6YDcSIgFAMmp1gyKDUCIgEwMiA1AiIBQDJ4dYMiADAgAAQDIgNAIiAAAycDUCAAAAMmg1i6KDcTIgNwMCAAAAAAADogNwMgAlAiIAYSAAAAMqA1wwIAMDAAAQIiAxAgAAADIgdYICADAyIDICIgMAIAAAAyqHUQAAAAMiA1A6eDfXIgNwMiAhAAAAADYsNwciA3AyIDMiIAAAMig1DiIAIAAAAAIiA0AyIBUDJgNQIAACAgAAACIgMAMCAxAyODWKIgAAMig1C6fHfHIgNwIAAAAAAAADpsNUsiA3AiIAMCIAAAMmo1UiIAACAAAgIiA0AgAAADIgNQIAACAgAAECIgFQIiAhAyaDUCAAAAMmA3gyIDcHIgNwAAAAAAAAADIsNwciA3AgAAIAAAAAMiABAgIAACAAAAIgAAAAAAADIgYQAAAAAgAAACIgMQAAAAAyYDQCIgMAIiA1AyIDePIgNwMgAFAAAAADIgNwciA1AyIDcCIAFAMiA1AiAAEAAAAgIiA1AiIBUDIgNQIAACAgAAADIgJQMiA1AyIDWYAAAAMiA1Ay+DWXIgN4MCABAAAAADIoNYciA3AyIAdCAAAANig1AiAAMAAAAAIiAVAiIBQDp4NRYiAUAgAAACIgAAIiAkAiICQAAAAAMmg3U+fDUTIgNxMgAQAAAAADJoNYMmA3AyIBcSIAAAOiA1AiAAICAAAgMiAwAiAAADJ4NRoCACAgAAADIgAQIiAlAyIDQAAAAAMig1wyKDcHIgNwMAAgAAAAADJgJwIAABAwADcAAAAAMiAxAAAAAAAAAAIAAAAgAAEDIgJQAAAAAAAAAAAAAAIAABAiIDAAAAAAMiA1A2eDcTIgNwMiA1AiICED5sNwsiA3AyIDcCIgAQOig1EyIAECIgJgIiA0AyIDUDJgNVoAACAyICEDIgNQMCAlAyMDUAAAAAMmB1C2IDMHIgMwAAABAAAAADIoMwIiAAAAAAAAIAAAMmgxAyAAICAAAgIiAwAgAAADIgMQIAACAgAAACIAAAAAABAyKHACIgIAMiA1AzuHcbIgNwMiQ1FiIBADN4P6siA1A6LD8eIgNgMjp1QyIDcDIAJQMiA1AyIDUDI4NQMiAzAyIDEDIgNQMiA1QyILX+IgJAMjh3iy6DeDIgNwMqAhAiIAADIoNYMiA1AiIDMCAAAAMig1xwIBUCAAAwIiA1AyAAEDI4NQIAACAgAAADIgNAIiAgAyIDUAAAAAMmg1mypDcDIgNwIgABAAAAADIgNwIAABAgAAIAAAAAMiA1QwIAICAAAgIiAwAAAAEDIgMQIAADAAAAACAAAAIAAAAgACUAAAAAMiAxhyoDeDIgNwIqAhAAAAADIgNwMiA1AiAAICIAAQMiA1AiIAEAAAAAIiA1AgACADIgNQIAACAiAAACIgNQIiAhAyIDUAAAAAMnA1AyIDUDIgNwMAABAAAAADJgNwMiA1AiIDcCAAAAMiA1AyICECAAAQICAAAgAAADIgNQIiABAgAAEDIgNQIiAgAyIDEAAAAAMiA1AyMDcDIgNwIAABAAAAADIoNwMiA1AiAAICIAAAMiA1CiAAACAAAAIgAFAgAAADIgNQIAACAgAAADIgMQIiAhAyaDQCIgMAMiA1A6KDcTIgNwMAAAAAAAADIgNwMiA1AiIDMCAgFAMiA1AgAAEAAAAAIgAAAiIBQDJoNQIAABAAAAACIgJAIiAlAiIDQAAAAAMiA1AyITUDIgNwIAABAAAAADIoNQMiA1AyIDcCIgEAMiE1EyIAUDIABQMiAVAiIBQDIhJQIiAhAyIAEDIgNQMiAlAy8DUSIgMQMiA1AA=";

  // 已移除 322KB 的 EUC-KR 码表，改用运行时自带的 TextDecoder（WebView 可用）。
  // 没有 TextDecoder 的环境退回 UTF-8：标签/链接/图片是 ASCII，仍能正常解析。

  init() {
    this.domainNumber = this.loadData("domainNumber") || "556";
  }

  get baseUrl() {
    return `https://wfwf${this.domainNumber}.com`;
  }

  // Helper method to show an input dialog
  async showInputDialog(title, validator) {
    return UI.showInputDialog(title, validator);
  }

  // Helper method to show a toast message
  showToast(message) {
    UI.showMessage(message);
  }

  // Settings（全部汉化）
  settings = {
    sourceType: {
      type: "select",
      title: "内容类型",
      options: [
        { value: "webtoon", text: "连载漫画" },
        { value: "end", text: "完结漫画" },
        { value: "comic", text: "漫画书" },
      ],
      default: "webtoon",
    },
    domainNumber: {
      type: "callback",
      title: "设置域名编号",
      description: "手动填写域名编号，例如 556 代表 wfwf556.com",
      callback: async () => {
        const n = await this.showInputDialog("请输入域名编号", (value) => {
          if (!value || isNaN(parseInt(value))) return "请输入有效的数字";
          return null;
        });
        if (n) {
          this.saveData("domainNumber", n);
          this.domainNumber = n;
          this.showToast(`域名已更新为：wfwf${n}.com`);
        }
      },
    },
    autoRefresh: {
      type: "callback",
      title: "自动探测可用域名",
      description: "在当前编号附近逐个探测，自动切换到能打开的域名",
      callback: async () => {
        try {
          this.showToast("正在探测可用域名...");
          const base = parseInt(this.domainNumber, 10) || 556;
          const candidates = [];
          for (let i = 0; i <= 8; i++) {
            candidates.push(String(base + i));
            if (i > 0) candidates.push(String(base - i));
          }
          for (const n of candidates) {
            try {
              const doc = await this.fetchHtml(`https://wfwf${n}.com/ing`);
              if (doc && doc.querySelectorAll("a.t-card").length) {
                this.saveData("domainNumber", n);
                this.domainNumber = n;
                this.showToast(`已切换到可用域名：wfwf${n}.com`);
                return;
              }
            } catch (e) {}
          }
          this.showToast("未找到可用域名，请手动填写");
        } catch (e) {
          this.showToast(`探测失败：${e.message}`);
        }
      },
    },
  };

  // 新版站点的栏目路径
  browsePath() {
    const t = this.loadSetting("sourceType") || "webtoon";
    return t === "comic" ? "cm" : t === "end" ? "end" : "ing";
  }

  textOf(el) {
    return el && el.text ? String(el.text).trim() : "";
  }

  // base64 解码为 bit 数组（不依赖 atob，兼容 WebView）
  hangulBits() {
    if (this._hangulBits) return this._hangulBits;
    const abc =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const out = [];
    let acc = 0;
    let n = 0;
    for (let i = 0; i < this.EUCKR_HANGUL_BITS.length; i++) {
      const v = abc.indexOf(this.EUCKR_HANGUL_BITS[i]);
      if (v < 0) continue;
      acc = (acc << 6) | v;
      n += 6;
      if (n >= 8) {
        n -= 8;
        out.push((acc >> n) & 0xff);
        acc &= (1 << n) - 1;
      }
    }
    this._hangulBits = out;
    return out;
  }

  // 把搜索词编码成站点期望的 EUC-KR 查询参数。
  // 旧版 Kotlin 源用的是 URLEncoder.encode(query, "EUC-KR")：
  // 只有韩文音节/字母/数字会被提交，其它字符（汉字、符号）会被丢弃。
  encodeQuery(text) {
    const s = String(text || "");
    const bits = this.hangulBits();
    const bytes = [];
    for (let i = 0; i < s.length; i++) {
      const cp = s.charCodeAt(i);
      if (cp < 0x80) {
        bytes.push(cp);
        continue;
      }
      const idx = cp - 0xac00;
      if (idx < 0 || idx >= 11172) continue;
      if (!(bits[idx >> 3] & (1 << (7 - (idx & 7))))) continue;
      // 可编码音节按 Unicode 顺序连续占用 0xB0A1..，数前面的位数即为序号
      let rank = 0;
      for (let j = 0; j < idx; j++) {
        if (bits[j >> 3] & (1 << (7 - (j & 7)))) rank++;
      }
      bytes.push(0xb0 + Math.floor(rank / 94), 0xa1 + (rank % 94));
    }
    let out = "";
    for (let i = 0; i < bytes.length; i++) {
      out += "%" + ("0" + bytes[i].toString(16).toUpperCase()).slice(-2);
    }
    return out;
  }

  // multiPageComicList 需要的是 maxPage，而不是 hasNextPage。
  // 站点分页条只显示当前页附近的 10 个页码，因此取「当前页」与「可见最大
  // 页码」中较大者；翻到最后一页时没有更大的页码链接，就会停住。
  parseMaxPage(html, page) {
    let max = Math.max(1, page || 1);
    const links = html.querySelectorAll(".pagi .pg-btn[href]") || [];
    for (const el of links) {
      const href = el.attributes ? el.attributes["href"] || "" : "";
      const m = href.match(/[?&]pg=(\d+)/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    }
    return max;
  }

  // 漫画书用 /cl + /cv，连载漫画用 /list + /view
  comicPaths(comicId) {
    const m = String(comicId).match(/^cl:(\d+)$/);
    return m
      ? { detail: "cl", reader: "cv", id: m[1] }
      : { detail: "list", reader: "view", id: String(comicId) };
  }

  // 发现 / 列表页：新版统一用 a.t-card 卡片
  explore = [
    {
      type: "multiPageComicList",
      title: "狼漫画",
      load: async (page) => {
        const p = Math.max(1, page || 1);
        const section = this.browsePath();
        const url = `${this.baseUrl}/${section}?pg=${p}`;
        const html = await this.fetchHtml(url);
        const comics = html
          .querySelectorAll("a.t-card")
          .map((item) => this.parseComic(item))
          .filter((c) => c && c.id);
        const maxPage = await this.getMaxPage(html, p, section, "o=n");
        return { comics, maxPage };
      },
    },
  ];

  // 分类（新版只有全部，排序用选项切换）
  category = {
    title: "狼漫画",
    parts: [
      {
        name: "分类",
        type: "fixed",
        categories: [
          {
            label: "全部",
            target: {
              page: "category",
              attributes: { category: "all", param: "" },
            },
          },
        ],
      },
    ],
  };

  categoryComics = {
    optionList: [
      { label: "排序", options: ["latest-最近更新", "popular-热门作品"] },
    ],
    load: async (category, param, options, page) => {
      const p = Math.max(1, page || 1);
      const section = this.browsePath();
      const order = options && options[0] === "popular" ? "o=r" : "o=n";
      const url = `${this.baseUrl}/${section}?${order}&pg=${p}`;
      const html = await this.fetchHtml(url);
      const comics = html
        .querySelectorAll("a.t-card")
        .map((item) => this.parseComic(item))
        .filter((c) => c && c.id);
      const maxPage = await this.getMaxPage(html, p, section, order);
      return { comics, maxPage };
    },
  };

  // 搜索：新版路径 /sh?q=，查询参数必须是 EUC-KR 编码
  search = {
    load: async (query, options, page) => {
      if (!query || query.length < 2) throw new Error("请至少输入两个字符");
      const url = `${this.baseUrl}/sh?q=${this.encodeQuery(query)}`;
      const html = await this.fetchHtml(url);
      const comics = html
        .querySelectorAll("a.t-card")
        .map((item) => this.parseComic(item))
        .filter((c) => c && c.id);
      return { comics, maxPage: 1 };
    },
  };

  // 详情 / 阅读：连载漫画 /list + /view，漫画书 /cl + /cv
  comic = {
    loadInfo: async (comicId) => {
      const p = this.comicPaths(comicId);
      const url = `${this.baseUrl}/${p.detail}?toon=${p.id}`;
      const html = await this.fetchHtml(url);
      const title = this.textOf(html.querySelector("h1.w-title"));
      const coverEl = html.querySelector(".thumb-wrap img");
      const cover =
        coverEl && coverEl.attributes ? coverEl.attributes["src"] || "" : "";
      const desc = this.textOf(html.querySelector(".summary"));
      const tags = (html.querySelectorAll(".genre-tags a.gtag") || [])
        .map((el) => this.textOf(el))
        .filter(Boolean);

      const chapters = new Map();
      for (const el of html.querySelectorAll("a.ep-item") || []) {
        const href = el.attributes ? el.attributes["href"] || "" : "";
        const m = href.match(/[?&]num=(\d+)/);
        const id = m
          ? m[1]
          : el.attributes && el.attributes["data-num"]
            ? el.attributes["data-num"]
            : "";
        const name = this.textOf(el.querySelector(".ep-title"));
        if (id && name) chapters.set(id, name);
      }

      const dateEl = html.querySelector("a.ep-item .ep-date");
      return new ComicDetails({
        title: title || "未知标题",
        author: "未知作者",
        description: desc,
        cover,
        tags: tags.length ? { 标签: tags } : {},
        chapters,
        updateTime: dateEl ? this.textOf(dateEl) : "",
      });
    },
    loadEp: async (comicId, chapterId) => {
      const p = this.comicPaths(comicId);
      const url = `${this.baseUrl}/${p.reader}?toon=${p.id}&num=${chapterId}`;
      const html = await this.fetchHtml(url);
      const images = (html.querySelectorAll("#vimg-area img[data-src]") || [])
        .map((img) => (img.attributes ? img.attributes["data-src"] : ""))
        .filter(Boolean);
      if (!images.length) throw new Error("未找到章节图片");
      return { images };
    },
    onImageLoad: (url) => ({
      url,
      headers: { Referer: this.baseUrl + "/" },
    }),
  };

  // 列表卡片解析（新版：a.t-card）
  parseComic(item) {
    const textOf = (el) => this.textOf(el);
    const href = item.attributes ? item.attributes["href"] || "" : "";
    const m = href.match(/[?&]toon=(\d+)/);
    const isComic = /^\/cl\b/.test(href);
    const img = item.querySelector(".t-img img");
    const cover = img && img.attributes ? img.attributes["src"] || "" : "";
    const title =
      textOf(item.querySelector(".t-title")) ||
      (img && img.attributes ? img.attributes["alt"] || "" : "") ||
      "未知标题";
    return { id: m ? (isComic ? "cl:" + m[1] : m[1]) : "", title, cover };
  }

  // 当前页码（分页条上的 .on），用于探测最后一页
  parseCurrentPage(html) {
    const on = html.querySelector(".pagi .pg-btn.on");
    if (!on) return 0;
    const n = parseInt(this.textOf(on), 10);
    return isNaN(n) ? 0 : n;
  }

  // 首次加载某个栏目/排序时，请求一个超大页码。站点会把页码夹到最后一页，
  // 分页条上的 .on 就是真实总页数，缓存后所有翻页都能正确结束。
  async getMaxPage(html, page, section, order) {
    const key = section + "|" + order;
    if (this._maxPageCache && this._maxPageCache[key]) {
      return this._maxPageCache[key];
    }
    let max = this.parseMaxPage(html, page); // 探测失败时的兜底
    try {
      const probe = await this.fetchHtml(
        `${this.baseUrl}/${section}?${order}&pg=999999`,
      );
      const last = this.parseCurrentPage(probe);
      if (last > 0) max = last;
    } catch (e) {}
    if (!this._maxPageCache) this._maxPageCache = {};
    this._maxPageCache[key] = max;
    return max;
  }

  // 读取网页：站点返回 euc-kr。
  // 1.3.2：应用侧已修好取字节通道（engine.ts 保留原始字节，不再先 UTF-8 解码
  // 再重编码），这里的 TextDecoder 现在能真正拿到 euc-kr 原始字节。
  // 优先 euc-kr，个别运行时只认 cp949 别名也能兜住；两者都没有才退回 UTF-8
  // （标签/链接/图片仍是 ASCII，不影响看生肉）。
  async fetchHtml(url, options = {}) {
    const headers = Object.assign(
      {
        "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
        Referer: this.baseUrl + "/",
      },
      options.headers || {},
    );
    const res = await fetch(url, { headers });
    if (!res || res.status !== 200) {
      throw new Error(`请求失败：HTTP ${res ? res.status : "无响应"}`);
    }

    let body = "";
    if (typeof TextDecoder === "undefined") {
      body = await res.text();
    } else {
      const buf = await res.arrayBuffer();
      const decode = (label) => {
        try {
          return new TextDecoder(label).decode(buf);
        } catch (e) {
          return "";
        }
      };
      const kr = decode("euc-kr") || decode("cp949");
      const utf = decode("utf-8");
      const bad = (s) => (s.match(/\ufffd/g) || []).length;
      // 哪种解码的乱码字符更少就用哪种，兼容只实现了 UTF-8 的运行时
      body = kr && bad(kr) < bad(utf) ? kr : utf || kr;
    }

    if (!body || body.length < 200) {
      throw new Error("页面为空，可能是域名已失效");
    }
    return new HtmlDocument(body);
  }
}
