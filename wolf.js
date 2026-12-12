class WolfComicSource extends ComicSource {
  // Required metadata
  name = "狼漫画（生肉）";
  key = "wolf_comics";
  version = "1.3.2";
  minAppVersion = "1.0.0";
  url =
    "https://gh-proxy.com/https://raw.githubusercontent.com/Y-Ymeow/venera-configs/main/wolf.js";

  // Class properties
  domainNumber = 0;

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

  // 发现 / 列表页：新版统一用 a.t-card 卡片
  explore = [
    {
      type: "multiPageComicList",
      title: "狼漫画",
      load: async (page) => {
        const url = `${this.baseUrl}/${this.browsePath()}?pg=${page}`;
        const html = await this.fetchHtml(url);
        const comics = html
          .querySelectorAll("a.t-card")
          .map((item) => this.parseComic(item))
          .filter((c) => c && c.id);
        return {
          comics,
          hasNextPage: !!html.querySelector(".pagi .pg-btn.arr[href]"),
        };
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
    load: async (categoryKey, optionKey, page) => {
      const order = optionKey === "popular" ? "o=r" : "o=n";
      const url = `${this.baseUrl}/${this.browsePath()}?${order}&pg=${page}`;
      const html = await this.fetchHtml(url);
      const comics = html
        .querySelectorAll("a.t-card")
        .map((item) => this.parseComic(item))
        .filter((c) => c && c.id);
      return {
        comics,
        hasNextPage: !!html.querySelector(".pagi .pg-btn.arr[href]"),
      };
    },
  };

  // 搜索：新版路径 /sh?q=
  search = {
    load: async (query, options, page) => {
      if (!query || query.length < 2) throw new Error("请至少输入两个字符");
      const url = `${this.baseUrl}/sh?q=${encodeURIComponent(query)}`;
      const html = await this.fetchHtml(url);
      const comics = html
        .querySelectorAll("a.t-card")
        .map((item) => this.parseComic(item))
        .filter((c) => c && c.id);
      return { comics, hasNextPage: false };
    },
  };

  // 详情 / 阅读（新版：/list?toon=、/view?toon=&num=）
  comic = {
    loadInfo: async (comicId) => {
      const url = `${this.baseUrl}/list?toon=${comicId}`;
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
      const url = `${this.baseUrl}/view?toon=${comicId}&num=${chapterId}`;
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
    const img = item.querySelector(".t-img img");
    const cover = img && img.attributes ? img.attributes["src"] || "" : "";
    const title =
      textOf(item.querySelector(".t-title")) ||
      (img && img.attributes ? img.attributes["alt"] || "" : "") ||
      "未知标题";
    return { id: m ? m[1] : "", title, cover };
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
