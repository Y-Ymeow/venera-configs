class PandaToonsSource extends ComicSource {
  // Required metadata
  name = "PandaToons";
  key = "pandatoons";
  version = "1.0.0";
  minAppVersion = "1.0.0";
  url =
    "https://gh-proxy.com/https://raw.githubusercontent.com/Y-Ymeow/venera-configs/main/pandatoons.js";

  baseUrl = "https://pandatoons.com";

  // 站点用 lang cookie 决定标题/章节名是韩语还是英语
  settings = {
    language: {
      type: "select",
      title: "显示语言",
      options: [
        { value: "en", text: "英语（English）" },
        { value: "ko", text: "韩语（한국어）" },
      ],
      default: "en",
    },
  };

  init() {
    this.applyLang();
  }

  applyLang() {
    const lang = this.loadSetting("language") || "en";
    Network.setCookies(this.baseUrl, [
      new Cookie({ name: "lang", value: lang, domain: "pandatoons.com" }),
    ]);
  }

  textOf(el) {
    return el && el.text ? String(el.text).trim() : "";
  }

  async fetchHtml(url) {
    this.applyLang();
    const res = await Network.get(url, { referer: this.baseUrl + "/" });
    if (!res || res.status !== 200) {
      throw new Error(`请求失败：HTTP ${res ? res.status : "无响应"}`);
    }
    return new HtmlDocument(res.body);
  }

  // 列表/搜索共用卡片：a.card[href^="/manhwa/"]
  parseComic(item) {
    const href = item.attributes ? item.attributes["href"] || "" : "";
    const m = href.match(/\/manhwa\/([^/?#]+)/);
    if (!m) return null;
    const img = item.querySelector("img.cover") || item.querySelector("img");
    let cover = img && img.attributes ? img.attributes["src"] || "" : "";
    if (cover.indexOf("//") === 0) cover = "https:" + cover;
    else if (cover.indexOf("/") === 0) cover = this.baseUrl + cover;
    const titleEl = item.querySelector(".meta .title");
    const subEl = item.querySelector(".meta .sub");
    return new Comic({
      id: m[1],
      title: titleEl ? this.textOf(titleEl) : "未知标题",
      subTitle: subEl ? this.textOf(subEl) : "",
      cover,
    });
  }

  // <div class="pager"><span class="current">1 / 10</span> ...
  parseMaxPage(doc, page) {
    const cur = doc.querySelector(".pager .current");
    if (cur) {
      const m = this.textOf(cur).match(/(\d+)\s*\/\s*(\d+)/);
      if (m) return Math.max(1, parseInt(m[2], 10));
    }
    return Math.max(1, page || 1);
  }

  // 发现页：按人气排序，page 从 1 开始
  explore = [
    {
      type: "multiPageComicList",
      title: "PandaToons",
      load: async (page) => {
        const p = Math.max(1, page || 1);
        const doc = await this.fetchHtml(
          `${this.baseUrl}/browse?sort=ranking&page=${p}`,
        );
        const comics = (doc.querySelectorAll(".grid a.card") || [])
          .map((item) => this.parseComic(item))
          .filter(Boolean);
        return { comics, maxPage: this.parseMaxPage(doc, p) };
      },
    },
  ];

  // 分类：站点 /browse 的 genre 参数，最后一项为成人页
  category = {
    title: "PandaToons",
    parts: [
      {
        name: "分类",
        type: "fixed",
        categories: [
          "全部",
          "动作",
          "冒险",
          "喜剧",
          "剧情",
          "奇幻",
          "历史",
          "恐怖",
          "武侠",
          "成人",
          "悬疑",
          "心理",
          "爱情",
          "科幻",
          "日常",
          "运动",
          "惊悚",
          "成人专区",
        ],
        categoryParams: [
          "",
          "1",
          "2",
          "3",
          "4",
          "5",
          "13",
          "6",
          "15",
          "16",
          "7",
          "14",
          "8",
          "9",
          "10",
          "11",
          "12",
          "adult",
        ],
        itemType: "category",
      },
    ],
    enableRankingPage: false,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      const p = Math.max(1, page || 1);
      const sort = options && options[0] ? options[0] : "ranking";
      const url = param === "adult"
        ? `${this.baseUrl}/browse?rating=adult&sort=${sort}&page=${p}`
        : `${this.baseUrl}/browse?genre=${param || ""}&sort=${sort}&page=${p}`;
      const doc = await this.fetchHtml(url);
      const comics = (doc.querySelectorAll(".grid a.card") || [])
        .map((item) => this.parseComic(item))
        .filter(Boolean);
      return { comics, maxPage: this.parseMaxPage(doc, p) };
    },
    optionList: [
      {
        label: "排序",
        options: [
          "ranking-实时排名",
          "updated-最近更新",
          "popular-热门作品",
          "new-最新加入",
        ],
      },
    ],
  };

  // 搜索：GET /search?searched=1&q=
  search = {
    load: async (query, options, page) => {
      if (!query || query.length < 2) throw new Error("请至少输入两个字符");
      const doc = await this.fetchHtml(
        `${this.baseUrl}/search?searched=1&q=${encodeURIComponent(query)}`,
      );
      const comics = (doc.querySelectorAll("a.card") || [])
        .map((item) => this.parseComic(item))
        .filter(Boolean);
      return { comics, maxPage: 1 };
    },
  };

  comic = {
    loadInfo: async (comicId) => {
      const doc = await this.fetchHtml(`${this.baseUrl}/manhwa/${comicId}`);

      const title = this.textOf(doc.querySelector(".detail-info h1"));
      const coverEl = doc.querySelector(".detail-cover img");
      const cover =
        coverEl && coverEl.attributes ? coverEl.attributes["src"] || "" : "";
      const desc = this.textOf(doc.querySelector(".synopsis"));

      let author = "";
      for (const tr of doc.querySelectorAll(".facts tr") || []) {
        const tds = tr.querySelectorAll("td");
        if (tds.length < 2) continue;
        const key = this.textOf(tds[0]);
        if (key === "작가" || key === "그림" || key === "Author" || key === "Artist") {
          author = this.textOf(tds[1]);
          if (key === "작가" || key === "Author") break;
        }
      }

      const tags = (doc.querySelectorAll(".genre-tags .tag") || [])
        .map((el) => this.textOf(el))
        .filter(Boolean);

      const chapters = new Map();
      let updateTime = "";
      for (const a of doc.querySelectorAll(".chapters a.chapter-row") || []) {
        const href = a.attributes ? a.attributes["href"] || "" : "";
        const m = href.match(/\/read\/([^/?#]+)/);
        const name = this.textOf(a.querySelector(".chapter-name"));
        if (!m || !name) continue;
        chapters.set(m[1], name);
        if (!updateTime) {
          const dateEl = a.querySelector(".when");
          if (dateEl) updateTime = this.textOf(dateEl);
        }
      }

      return new ComicDetails({
        title: title || "未知标题",
        author: author || "未知作者",
        description: desc,
        cover,
        tags: tags.length ? { 标签: tags } : {},
        chapters,
        updateTime,
      });
    },

    // 图片地址写在 <script>window.READER_PAGES = [...]</script> 里
    loadEp: async (comicId, chapterId) => {
      const res = await Network.get(`${this.baseUrl}/read/${chapterId}`, {
        referer: this.baseUrl + "/",
      });
      if (!res || res.status !== 200) {
        throw new Error(`请求失败：HTTP ${res ? res.status : "无响应"}`);
      }
      const m = String(res.body).match(
        /window\.READER_PAGES\s*=\s*(\[[\s\S]*?\]);/,
      );
      if (!m) throw new Error("未找到章节图片");
      const images = JSON.parse(m[1]);
      if (!images.length) throw new Error("未找到章节图片");
      return { images };
    },

    onImageLoad: (url) => ({ url, headers: { Referer: this.baseUrl + "/" } }),
  };
}
