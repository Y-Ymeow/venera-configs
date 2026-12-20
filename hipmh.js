/** @type {import('./_venera_.js')} */
class Hipmh extends ComicSource {
    name = "嬉皮漫画"
    key = "hipmh"
    version = "2.0.3"
    minAppVersion = "1.6.0"
    url = "https://cdn.jsdelivr.net/gh/Y-Ymeow/venera-configs@main/hipmh.js"

    siteBase = "https://m.hipmh.com"
    apiUrl = "https://hipapi1.s3file.top"
    readerUrl = "https://reader.hipmh.top"
    coverUrl = "https://cover.s3imgs.top"
    userAgent = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"

    imageHosts = [
        "hip-tx-1.s3imgs.top",
        "hip-cf-1.s3imgs.top",
        "hip-tx-s1.s3imgs.top",
        "hip-cf-s1.s3imgs.top",
    ]

    browseOptions = [
        ["人气榜", "/popularity"],
        ["本周热门", "/weekly"],
        ["首页推荐", "/"],
        ["首页近期更新", "/#recent"],
        ["最新上架", "/new-releases"],
        ["完结推荐", "/completed"],
        ["随机作品", "/random"],
        ["类型 · 国漫", "/category/cn"],
        ["类型 · 韩漫", "/category/ko"],
        ["类型 · 日漫", "/category/jp"],
        ["题材 · 系统", "/genre/xi-tong"],
        ["题材 · 玄幻", "/genre/xuan-huan"],
        ["题材 · 穿越", "/genre/chuan-yue"],
        ["题材 · 大女主", "/genre/da-nv-zhu"],
        ["题材 · 逆袭", "/genre/ni-xi"],
        ["题材 · 武侠", "/genre/wu-xia"],
        ["题材 · 重生", "/genre/chong-sheng"],
        ["题材 · 动作", "/genre/dong-zuo"],
        ["题材 · 冒险", "/genre/mao-xian"],
        ["题材 · 复仇", "/genre/fu-chou"],
        ["题材 · 异能", "/genre/yi-neng"],
        ["题材 · 剧情", "/genre/ju-qing"],
        ["题材 · 宫斗", "/genre/gong-dou"],
        ["标签 · 高分韩漫", "/tag/gao-fen-han-man"],
        ["标签 · 高分国漫", "/tag/gao-fen-guo-man"],
        ["标签 · 人气榜新上榜", "/tag/ren-qi-bang-xin-shang-bang"],
        ["标签 · 完结榜新上榜", "/tag/wan-jie-bang-xin-shang-bang"],
        ["状态 · 连载中", "/status/ongoing"],
        ["状态 · 已完结", "/status/completed"],
    ]

    settings = {
        reading_line: {
            title: "阅读线路（切换后请重新加载章节）",
            type: "select",
            options: [
                { value: "line1", text: "线路1" },
                { value: "line2", text: "线路2" },
            ],
            default: "line1",
        },
        cc: {
            title: "简繁转换（重新整理后生效，不转换漫画图片）",
            type: "select",
            options: [
                { value: "s", text: "简体" },
                { value: "t", text: "繁體" },
            ],
            default: "s",
        },
    }

    _setting(key, def) {
        try {
            const v = this.loadSetting(key);
            return v === null || v === undefined || v === "" ? def : v;
        } catch (e) {
            return def;
        }
    }

    _ccMode() {
        return this._setting("cc", "s");
    }

    _coverUrl(path) {
        if (!path) return "";
        if (/^https?:\/\//i.test(path)) return path;
        return this.coverUrl + (String(path).startsWith("/") ? path : "/" + path);
    }

    _joinImage(base, path) {
        if (!path) return "";
        if (/^https?:\/\//i.test(path)) return path;
        const b = String(base || "").replace(/\/+$/, "");
        if (String(path).startsWith("/")) return b + path;
        return b + "/" + path;
    }

    _apiHeaders() {
        return {
            "Accept": "application/json, text/plain, */*",
            "Referer": this.siteBase + "/",
            "User-Agent": this.userAgent,
        };
    }

    _webHeaders(extra) {
        const h = {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Referer": this.siteBase + "/",
            "User-Agent": this.userAgent,
        };
        if (extra) Object.assign(h, extra);
        return h;
    }

    _apiLastTime = 0

    async _apiGet(url) {
        const now = Date.now();
        const wait = this._apiLastTime + 250 - now;
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        this._apiLastTime = Date.now();
        let res = await Network.get(url, this._apiHeaders());
        if (res && (res.status === 429 || res.status === 503)) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            this._apiLastTime = Date.now();
            res = await Network.get(url, this._apiHeaders());
        }
        if (!res) throw "网络请求失败";
        if (res.status !== 200) throw `请求失败：HTTP ${res.status}`;
        let json;
        try {
            json = JSON.parse(res.body);
        } catch (e) {
            throw "接口响应解析失败";
        }
        if (json.code !== 200) throw json.message || "接口返回错误";
        return json.data;
    }

    async _getHtml(pathOrUrl, extraHeaders) {
        const url = pathOrUrl.startsWith("http") ? pathOrUrl : this.siteBase + pathOrUrl;
        const res = await Network.get(url, this._webHeaders(extraHeaders));
        if (!res) throw "网络请求失败";
        if (res.status !== 200) throw `请求失败：HTTP ${res.status}`;
        return res.body || "";
    }

    _sitePage(path, page) {
        const p = page || 1;
        if (path.includes("#")) return path.split("#")[0] || "/";
        if (p <= 1) return path;
        return path + (path.includes("?") ? "&" : "?") + "page=" + p;
    }

    _parseCard(el, mode) {
        const attrs = el.attributes || {};
        const path = attrs["href"] || "";
        if (!path.startsWith("/works/") || path.length <= 7) return null;
        const id = path.substring("/works/".length).replace(/\/+$/, "");
        if (!id) return null;
        const img = el.querySelector("img");
        let title = attrs["aria-label"] || "";
        if (!title) {
            const tEl = el.querySelector(".manga-card-title") || el.querySelector("h3") || el.querySelector("h2");
            if (tEl) title = (tEl.text || "").trim();
        }
        if (!title && img && img.attributes) title = (img.attributes["alt"] || "").trim();
        if (!title || title === "COVER IMAGE") throw "作品缺少名称";
        const cover = img && img.attributes ? this._coverUrl(img.attributes["src"] || "") : "";
        return new Comic({
            id,
            title: this._cc(title, mode),
            cover,
            description: "",
        });
    }

    _parseListing(doc, opts, mode) {
        const recent = !!(opts && opts.recent);
        const home = !!(opts && opts.home);
        const selector = recent
            ? ".recent-updates-list a[href^='/works/']"
            : (home ? ".banner-slide a[href^='/works/'], .featured-card-link, .manga-card-link" : ".manga-card-link");
        const els = doc.querySelectorAll(selector);
        const comics = [];
        const seen = new Set();
        for (const el of els) {
            try {
                const c = this._parseCard(el, mode);
                if (c && !seen.has(c.id)) {
                    seen.add(c.id);
                    comics.push(c);
                }
            } catch (e) {}
        }
        const text = (doc.querySelector("body") ? doc.querySelector("body").text : "") || "";
        if (!comics.length && !text.includes("暫無內容") && !text.includes("暂无内容")) {
            throw "网站列表格式已变更，请更新源";
        }
        let hasNext = false;
        if (!recent && !home) {
            const next = doc.querySelector("a.pagination-next[href]");
            if (next && next.attributes && next.attributes["aria-disabled"] !== "true") hasNext = true;
        }
        return { comics, hasNext };
    }

    _parseApiItem(item, mode) {
        if (!item) return null;
        const id = String(item.mid || item.id || "");
        const title = this._cc(item.title || "", mode);
        if (!id || !title) return null;
        const coverPath = item.vertical_image_url || item.cover_image_url || "";
        return new Comic({
            id,
            title,
            cover: this._coverUrl(coverPath),
            description: "",
        });
    }

    _parseDetails(doc, mode) {
        const config = doc.getElementById("chapters-config");
        const h1 = doc.querySelector("h1");
        let title = h1 ? (h1.text || "").trim() : "";
        if (!title && config && config.attributes) title = config.attributes["data-title"] || "";
        if (!title) throw "作品页缺少名称";
        let cover = "";
        if (config && config.attributes) cover = this._coverUrl(config.attributes["data-cover"] || "");
        const authors = [];
        for (const a of doc.querySelectorAll("a[href^='/author/']")) {
            const t = (a.text || "").trim();
            if (t && !authors.includes(t)) authors.push(t);
        }
        const tags = [];
        for (const a of doc.querySelectorAll("#d-tab-info a[href^='/tag/']")) {
            const t = (a.text || "").trim().replace(/^#/, "");
            if (t && !tags.includes(t)) tags.push(t);
        }
        const synopsisParts = [];
        for (const p of doc.querySelectorAll("#d-info-content p")) {
            const t = (p.text || "").trim();
            if (t) synopsisParts.push(t);
        }
        const aliases = [];
        for (const el of doc.querySelectorAll("[data-alt-title-list] > [title]")) {
            const t = el.attributes ? (el.attributes["title"] || "").trim() : "";
            if (t && !aliases.includes(t)) aliases.push(t);
        }
        let description = synopsisParts.join("\n\n");
        if (aliases.length) {
            const aliasText = "別名：" + aliases.join(" / ");
            description = description ? description + "\n\n" + aliasText : aliasText;
        }
        let status = "unknown";
        const hasOngoing = doc.querySelector("a[href='/ongoing'][title='連載中']") || doc.querySelector("a[href='/status/ongoing'][title='連載中']");
        if (hasOngoing) status = "ongoing";
        else {
            const hasCompleted = doc.querySelector("a[href='/completed'][title='完結']") || doc.querySelector("a[href='/status/completed'][title='完結']");
            if (hasCompleted) status = "completed";
        }
        return {
            title: this._cc(title, mode),
            cover,
            author: this._cc(authors.join(", "), mode),
            genre: this._cc(tags.join(", "), mode),
            description: this._cc(description, mode),
            status,
            mid: config && config.attributes ? (config.attributes["data-mid"] || "") : "",
        };
    }

    _extractWorkId(url) {
        const m = String(url || "").match(/\/works\/([^/?#]+)/);
        return m ? m[1] : "";
    }

    async _browse(path, sort, page, mode) {
        const p = page || 1;
        if (path === "/random") {
            const countHtml = await this._getHtml(this._sitePage("/random", 1));
            const cdoc = new HtmlDocument(countHtml);
            const body = cdoc.querySelector("body");
            const total = body && body.attributes ? parseInt(body.attributes["data-total-count"]) : 0;
            cdoc.dispose();
            if (!(total > 0)) throw "网站没有提供随机作品清单";
            const index = randomInt(1, total + 1);
            const html = await this._getHtml(`${this.siteBase}/works/go?m=${index}`);
            const doc = new HtmlDocument(html);
            let workId = "";
            const canonical = doc.querySelector("link[rel='canonical']");
            if (canonical && canonical.attributes) workId = this._extractWorkId(canonical.attributes["href"] || "");
            const details = this._parseDetails(doc, mode);
            doc.dispose();
            if (!workId) throw "随机作品缺少链接";
            return {
                comics: [new Comic({
                    id: workId,
                    title: details.title,
                    cover: details.cover,
                    description: details.description,
                })],
                maxPage: p,
            };
        }
        const recent = path === "/#recent";
        const home = path === "/";
        const reqPath = recent ? "/" : path;
        const pageUrl = recent || home ? reqPath : this._sitePage(path, p);
        const html = await this._getHtml(pageUrl);
        const doc = new HtmlDocument(html);
        const config = doc.getElementById("manga-list-container");
        if (config && !recent && !home) {
            const attrs = config.attributes || {};
            const pairs = [];
            const mapping = [
                ["genre", "data-genre-id"],
                ["tag", "data-tag-id"],
                ["category", "data-category-id"],
                ["author", "data-author-id"],
                ["status", "data-status"],
            ];
            for (const [name, attr] of mapping) {
                const v = attrs[attr];
                if (v) pairs.push(`${name}=${encodeURIComponent(v)}`);
            }
            doc.dispose();
            if (pairs.length) {
                const url = `${this.apiUrl}/v1/mangas?${pairs.join("&")}&sort=${encodeURIComponent(sort || "updated")}&page=${p}&per_page=18`;
                const data = await this._apiGet(url);
                const items = data && Array.isArray(data.items) ? data.items : [];
                const comics = items.map((x) => this._parseApiItem(x, mode)).filter(Boolean);
                return {
                    comics,
                    maxPage: data && data.total_pages ? parseInt(data.total_pages) : p,
                };
            }
            // 没有筛选项时按普通网页列表解析
            const html2 = await this._getHtml(pageUrl);
            const doc2 = new HtmlDocument(html2);
            const listing = this._parseListing(doc2, { recent: false, home: false }, mode);
            doc2.dispose();
            return { comics: listing.comics, maxPage: listing.hasNext ? p + 1 : p };
        }
        const listing = this._parseListing(doc, { recent, home }, mode);
        doc.dispose();
        return { comics: listing.comics, maxPage: listing.hasNext ? p + 1 : p };
    }

    explore = [
        {
            title: "最新更新",
            type: "multiPageComicList",
            load: async (page) => {
                const p = page || 1;
                const mode = this._ccMode();
                const data = await this._apiGet(`${this.apiUrl}/v1/mangas?sort=updated&page=${p}&per_page=18`);
                const items = data && Array.isArray(data.items) ? data.items : [];
                const comics = items.map((x) => this._parseApiItem(x, mode)).filter(Boolean);
                return {
                    comics,
                    maxPage: data && data.total_pages ? parseInt(data.total_pages) : p,
                };
            },
        },
        {
            title: "人气榜",
            type: "multiPageComicList",
            load: async (page) => {
                const p = page || 1;
                const mode = this._ccMode();
                const html = await this._getHtml(this._sitePage("/popularity", p));
                const doc = new HtmlDocument(html);
                const listing = this._parseListing(doc, {}, mode);
                doc.dispose();
                return { comics: listing.comics, maxPage: listing.hasNext ? p + 1 : p };
            },
        },
        {
            title: "首页推荐",
            type: "multiPageComicList",
            load: async (page) => {
                const p = page || 1;
                if (p > 1) return { comics: [], maxPage: 1 };
                const mode = this._ccMode();
                const html = await this._getHtml("/");
                const doc = new HtmlDocument(html);
                const listing = this._parseListing(doc, { home: true }, mode);
                doc.dispose();
                return { comics: listing.comics, maxPage: 1 };
            },
        },
    ]

    category = {
        title: "嬉皮漫画",
        parts: [
            {
                name: "探索 / 榜单 / 分类",
                type: "fixed",
                itemType: "category",
                categories: ["人气榜", "本周热门", "首页推荐", "首页近期更新", "最新上架", "完结推荐", "随机作品", "类型 · 国漫", "类型 · 韩漫", "类型 · 日漫", "题材 · 系统", "题材 · 玄幻", "题材 · 穿越", "题材 · 大女主", "题材 · 逆袭", "题材 · 武侠", "题材 · 重生", "题材 · 动作", "题材 · 冒险", "题材 · 复仇", "题材 · 异能", "题材 · 剧情", "题材 · 宫斗", "标签 · 高分韩漫", "标签 · 高分国漫", "标签 · 人气榜新上榜", "标签 · 完结榜新上榜", "状态 · 连载中", "状态 · 已完结"],
                categoryParams: ["/popularity", "/weekly", "/", "/#recent", "/new-releases", "/completed", "/random", "/category/cn", "/category/ko", "/category/jp", "/genre/xi-tong", "/genre/xuan-huan", "/genre/chuan-yue", "/genre/da-nv-zhu", "/genre/ni-xi", "/genre/wu-xia", "/genre/chong-sheng", "/genre/dong-zuo", "/genre/mao-xian", "/genre/fu-chou", "/genre/yi-neng", "/genre/ju-qing", "/genre/gong-dou", "/tag/gao-fen-han-man", "/tag/gao-fen-guo-man", "/tag/ren-qi-bang-xin-shang-bang", "/tag/wan-jie-bang-xin-shang-bang", "/status/ongoing", "/status/completed"], 
            },
        ],
        enableRankingPage: false,
    }

    categoryComics = {
        load: async (category, param, options, page) => {
            const p = page || 1;
            const sort = (options && options[0]) || "updated";
            const mode = this._ccMode();
            const path = param || "/popularity";
            return await this._browse(path, sort, p, mode);
        },
        optionList: [
            {
                label: "分类排序（榜单保留网站排名）",
                options: ["updated-更新", "popular-热门", "latest-最新"],
            },
        ],
    }

    search = {
        load: async (keyword, options, page) => {
            const p = page || 1;
            const mode = this._ccMode();
            const q = String(keyword || "").trim();
            if (!q) {
                return await this._browse("/popularity", "updated", p, mode);
            }
            const data = await this._apiGet(
                `${this.apiUrl}/v1/search?q=${encodeURIComponent(q)}&page=${p}&page_size=20`
            );
            const list = data && Array.isArray(data.data) ? data.data : [];
            if (!list.length) throw "没有找到相关漫画";
            const comics = [];
            for (const item of list) {
                const id = String(item.id || "");
                const title = this._cc(item.title || "", mode);
                if (!id || !title) continue;
                comics.push(new Comic({
                    id,
                    title,
                    cover: this._coverUrl(item.vertical_image_url || item.cover_image_url || ""),
                    description: this._cc(item.description || "", mode),
                }));
            }
            return {
                comics,
                maxPage: data && data.total_pages ? parseInt(data.total_pages) : p,
            };
        },
        optionList: [],
    }

    comic = {
        loadInfo: async (id) => {
            const mode = this._ccMode();
            const html = await this._getHtml(`/works/${encodeURIComponent(id)}`);
            const doc = new HtmlDocument(html);
            const details = this._parseDetails(doc, mode);
            doc.dispose();
            if (!details.mid) throw "作品页缺少有效识别码";
            const chapters = new Map();
            let page = 1;
            let total = 0;
            let totalPages = 1;
            while (true) {
                const data = await this._apiGet(
                    `${this.apiUrl}/v1/manga/chapters?mid=${encodeURIComponent(details.mid)}&page=${page}&per_page=50&order=asc`
                );
                if (!data) throw "章节数据获取失败";
                const rp = parseInt(data.page);
                const tp = parseInt(data.total_pages);
                const tt = parseInt(data.total);
                if (rp !== page || !(tp >= 1 && tp <= 2000) || !(tt >= 0)) {
                    throw "章节分页数据异常";
                }
                total = tt;
                totalPages = tp;
                const items = Array.isArray(data.items) ? data.items : [];
                const before = chapters.size;
                for (const ch of items) {
                    const hid = String(ch.hid || "");
                    if (!hid || !/^[A-Za-z0-9_-]+$/.test(hid)) throw "章节数据缺少有效识别码";
                    if (!chapters.has(hid)) {
                        chapters.set(hid, this._cc(ch.title || "", mode));
                    }
                }
                if (page >= totalPages) {
                    if (chapters.size !== total) throw "章节目录正在变更或不完整，请重新整理";
                    break;
                }
                if (chapters.size <= before) throw "章节目录分页重复或遗漏，请重新整理";
                page++;
            }
            if (!chapters.size) throw "没有找到章节";
            const authors = details.author ? details.author.split(/\s*,\s*/).filter(Boolean) : [];
            const genres = details.genre ? details.genre.split(/\s*,\s*/).filter(Boolean) : [];
            const statusText = details.status === "completed" ? "已完结" : (details.status === "ongoing" ? "连载中" : "未知");
            return new ComicDetails({
                title: details.title,
                cover: details.cover,
                description: details.description,
                tags: {
                    "作者": authors,
                    "类型": genres,
                    "状态": [statusText],
                },
                chapters,
                subId: id,
                recommend: [],
            });
        },

        loadEp: async (comicId, epId) => {
            const readerPage = `${this.readerUrl}/chapter/${encodeURIComponent(epId)}`;
            const readHtml = await this._getHtml(readerPage, { "Referer": this.siteBase + "/" });
            const doc = new HtmlDocument(readHtml);
            const content = doc.getElementById("chapcontent");
            if (!content) throw "阅读页格式已变更，请更新源";
            const attrs = content.attributes || {};
            const apiHid = attrs["data-api-hid"] || "";
            const line = this._setting("reading_line", "line1");
            const apiBase = (attrs[`data-api-base-url-${line}`] || attrs["data-api-base-url"] || "").replace(/\/+$/, "");
            const imageBase = attrs[`data-chapter-img-base-${line}`] || attrs["data-chapter-img-base"] || "";
            const specialBase = attrs[`data-chapter-img-base-${line}s`] || imageBase;
            doc.dispose();
            if (!apiHid || !/^[A-Za-z0-9_-]+$/.test(apiHid)) throw "阅读页缺少章节识别码";
            if (apiBase && apiBase !== this.apiUrl) throw "阅读 API 已变更，请更新源";
            const res = await Network.get(
                `${this.apiUrl}/v2/chapter?hid=${encodeURIComponent(apiHid)}`,
                {
                    "Accept": "application/json, text/plain, */*",
                    "Referer": this.readerUrl + "/",
                    "User-Agent": this.userAgent,
                }
            );
            if (!res) throw "网络请求失败";
            if (res.status !== 200) throw `图片接口请求失败：HTTP ${res.status}`;
            let json;
            try {
                json = JSON.parse(res.body);
            } catch (e) {
                throw "图片接口响应解析失败";
            }
            if (json.code !== 200 || !json.data) throw json.message || "图片接口返回错误";
            const data = json.data;
            let images;
            if (Array.isArray(data.images)) images = data.images.slice();
            else if (typeof data.images === "string") images = this.decodeImages(data.images);
            else images = [];
            if (!Array.isArray(images) || !images.length) throw "此章节没有图片";
            if (data.order_id !== null && data.order_id !== undefined || data.sid !== null && data.sid !== undefined) {
                if (data.order_id === null || data.order_id === undefined || data.sid === null || data.sid === undefined) {
                    throw "图片排序资料不完整";
                }
                const orderId = Number(data.order_id);
                const sid = Number(data.sid);
                if (!Number.isFinite(orderId) || !Number.isFinite(sid)) throw "图片排序资料不完整";
                const n = images.length;
                const mulA = this._mul32(sid >>> 0, 2654435761);
                const mulB = this._mul32(n >>> 0, 2246822507);
                const xHi = (mulA[0] ^ mulB[0]) >>> 0;
                const xLo = (mulA[1] ^ mulB[1]) >>> 0;
                const mask = ((xHi % n) * (4294967296 % n) + (xLo % n)) % n;
                const idx = (((Number(orderId) >>> 0) ^ mask) >>> 0);
                if (!(idx >= 0 && idx < images.length)) throw "图片排序格式已变更，请更新源";
                images = images.filter((_, i) => i !== idx);
            }
            if (!images.length) throw "此章节没有有效图片";
            const base = data.line === 9 ? specialBase : imageBase;
            if (!base) throw "阅读页缺少图片线路";
            const hostMatch = String(base).match(/^https?:\/\/([^\/]+)/);
            if (hostMatch && !this.imageHosts.includes(hostMatch[1])) {
                // 站点新增线路时仍然尝试使用，避免直接失效
            }
            const urls = [];
            for (const path of images) {
                if (typeof path !== "string" || !path) continue;
                const u = this._joinImage(base, path);
                if (u && !urls.includes(u)) urls.push(u);
            }
            if (!urls.length) throw "此章节没有有效图片";
            return { images: urls };
        },

        onImageLoad: (url) => {
            const line = this._setting("reading_line", "line1");
            let target = url;
            if (line === "line2") {
                target = target
                    .replace(/hip-tx-1\.s3imgs\.top/g, "hip-cf-1.s3imgs.top")
                    .replace(/hip-tx-s1\.s3imgs\.top/g, "hip-cf-s1.s3imgs.top");
            } else {
                target = target
                    .replace(/hip-cf-1\.s3imgs\.top/g, "hip-tx-1.s3imgs.top")
                    .replace(/hip-cf-s1\.s3imgs\.top/g, "hip-tx-s1.s3imgs.top");
            }
            return {
                url: target,
                method: "GET",
                headers: {
                    "User-Agent": this.userAgent,
                    "Referer": this.readerUrl + "/",
                    "Accept": "image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
                },
            };
        },

        onThumbnailLoad: (url) => ({
            url,
            method: "GET",
            headers: {
                "User-Agent": this.userAgent,
                "Referer": this.siteBase + "/",
            },
        }),

        onClickTag: (namespace, tag) => ({ page: "search", keyword: tag }),

        link: {
            domains: ["m.hipmh.com", "www.hipmh.com", "hipmh.com"],
            linkToId: (url) => {
                const m = String(url).match(/\/works\/([^/?#]+)/);
                return m ? m[1] : null;
            },
        },
    }

    _mul32(a, b) {
        const a0 = a & 0xffff;
        const a1 = a >>> 16;
        const b0 = b & 0xffff;
        const b1 = b >>> 16;
        const p0 = a0 * b0;
        const p1 = a0 * b1;
        const p2 = a1 * b0;
        const p3 = a1 * b1;
        const carry = (p0 >>> 16) + (p1 & 0xffff) + (p2 & 0xffff);
        const lo = ((p0 & 0xffff) | ((carry & 0xffff) << 16)) >>> 0;
        const hi = (p3 + (p1 >>> 16) + (p2 >>> 16) + (carry >>> 16)) >>> 0;
        return [hi, lo];
    }

    decodeImages(raw) {
        if (!raw.startsWith("qM9") || !raw.endsWith("Z7") || raw.length <= 10) {
            throw "图片编码格式已变更，请更新源";
        }
        const body = raw.substring(3, raw.length - 2);
        const len = body.length - 5;
        if (len <= 0) throw "图片编码资料损坏";
        const c1 = Math.floor(len / 3);
        const c2 = Math.floor((len - c1) / 2);
        const b = len - c1 - c2;
        const p1 = body.substring(0, c2);
        const p2 = body.substring(c2, c2 + 2);
        const p3 = body.substring(c2 + 2, c2 + 2 + b);
        const p4 = body.substring(c2 + 2 + b, c2 + 2 + b + 3);
        const p5 = body.substring(c2 + 2 + b + 3);
        if (p2 !== "Vx" || p4 !== "pL0" || p5.length !== c1) {
            throw "图片编码资料损坏";
        }
        const combined = p5 + p1 + p3;
        let reversed = "";
        let block = 0;
        for (let i = 0; i < combined.length; i += 7) {
            const chunk = combined.substring(i, Math.min(i + 7, combined.length));
            reversed += (block % 2 !== 0) ? chunk.split("").reverse().join("") : chunk;
            block++;
        }
        const alphabet = "_-9876543210abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const base64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
        let translated = "";
        for (const ch of reversed) {
            const idx = alphabet.indexOf(ch);
            if (idx < 0) throw "图片编码含有无效字符";
            translated += base64[idx];
        }
        let encoded = translated.replace(/-/g, "+").replace(/_/g, "/");
        while (encoded.length % 4 !== 0) encoded += "=";
        const text = decodeURIComponent(escape(atob(encoded)));
        return JSON.parse(text);
    }


    _ccData = ["万与丑专业丛东丝丢两严丧个丬丰临为丽举么义乌乐乔习乡书买乱争于亏云亘亚产亩亲亵亸亿仅仆从仑仓仪们价众优伙会伛伞伟传伤伥伦伧伪伫体余佣佥侠侣侥侦侧侨侩侪侬俣俦俨俩俪俭债倾偬偻偾偿傥傧储傩儿兑兖党兰关兴兹养兽冁内冈册写军农冢冯冲决况冻净凄凉凌减凑凛几凤凫凭凯击凼凿刍划刘则刚创删别刬刭刽刿剀剂剐剑剥剧劝办务劢动励劲劳势勋勐勚匀匦匮区医华协单卖卜卢卤卧卫却卺厂厅历厉压厌厍厕厢厣厦厨厩厮县叁参叆叇双发变叙叠叶号叹叽吁后吓吕吗吣吨听启吴呒呓呕呖呗员呙呛呜咏咔咙咛咝咤咨咴咸哌响哑哒哓哔哕哗哙哜哝哟唛唝唠唡唢唣唤唿啧啬啭啮啰啴啸喷喽喾嗫嗬嗳嘘嘤嘱噜噼嚣嚯团园囱围囵国图圆圣圹场坂坏块坚坛坜坝坞坟坠垄垅垆垒垦垧垩垫垭垯垱垲垴埘埙埚埝埯堑堕塆塬墙壮声壳壶壸处备复够头夸夹夺奁奂奋奖奥妆妇妈妩妪妫姗姜娄娅娆娇娈娱娲娴婳婴婵婶媪嫒嫔嫱嬷孙学孪宁宝实宠审宪宫宽宾寝对寻导寿将尔尘尝尧尴尸尽层屃屉届属屡屦屿岁岂岖岗岘岙岚岛岭岳岽岿峃峄峡峣峤峥峦崂崃崄崭嵘嵚嵛嵝嵴巅巩巯币帅师帏帐帘帜带帧帮帱帻帼幂幞干并幺广庄庆庐庑库应庙庞废庼廪开异弃张弥弪弯弹强归当录彟彦彻径徕御忆忏忧忾怀态怂怃怄怅怆怜总怼怿恋恳恶恸恹恺恻恼恽悦悫悬悭悯惊惧惨惩惫惬惭惮惯愍愠愤愦愿慑慭憷懑懒懔戆戋戏戗战戬户扎扑扦执扩扪扫扬扰抚抛抟抠抡抢护报担拟拢拣拥拦拧拨择挂挚挛挜挝挞挟挠挡挢挣挤挥挦捞损捡换捣据捻掳掴掷掸掺掼揸揽揿搀搁搂搅携摄摅摆摇摈摊撄撑撵撷撸撺擞攒敌敛数斋斓斗斩断无旧时旷旸昙昼昽显晋晒晓晔晕晖暂暧札术朴机杀杂权条来杨杩杰极构枞枢枣枥枧枨枪枫枭柜柠柽栀栅标栈栉栊栋栌栎栏树栖样栾桊桠桡桢档桤桥桦桧桨桩梦梼梾检棂椁椟椠椤椭楼榄榇榈榉槚槛槟槠横樯樱橥橱橹橼檐檩欢欤欧歼殁殇残殒殓殚殡殴毁毂毕毙毡毵氇气氢氩氲汇汉污汤汹沓沟没沣沤沥沦沧沨沩沪沵泞泪泶泷泸泺泻泼泽泾洁洒洼浃浅浆浇浈浉浊测浍济浏浐浑浒浓浔浕涂涌涛涝涞涟涠涡涢涣涤润涧涨涩淀渊渌渍渎渐渑渔渖渗温游湾湿溃溅溆溇滗滚滞滟滠满滢滤滥滦滨滩滪漤潆潇潋潍潜潴澜濑濒灏灭灯灵灾灿炀炉炖炜炝点炼炽烁烂烃烛烟烦烧烨烩烫烬热焕焖焘煅煳煺熘爱爷牍牦牵牺犊犟犭状犷犸犹狈狍狝狞独狭狮狯狰狱狲猃猎猕猡猪猫猬献獭玑玙玚玛玮环现玱玺珉珏珐珑珰珲琎琏琐琼瑶瑷璇璎瓒瓮瓯电画畅畲畴疖疗疟疠疡疬疮疯疱疴痈痉痒痖痨痪痫痴瘅瘆瘗瘘瘪瘫瘾瘿癞癣癫癯皑皱皲盏盐监盖盗盘眍眦眬着睁睐睑瞆瞒瞩矫矶矾矿砀码砖砗砚砜砺砻砾础硁硅硕硖硗硙硚确硷碍碛碜碱碹磙礼祎祢祯祷祸禀禄禅离秃秆种积称秽秾稆税稣稳穑穷窃窍窑窜窝窥窦窭竖竞笃笋笔笕笺笼笾筑筚筛筜筝筹签简箓箦箧箨箩箪箫篑篓篮篱簖籁籴类籼粜粝粤粪粮糁糇紧絷纟纠纡红纣纤纥约级纨纩纪纫纬纭纮纯纰纱纲纳纴纵纶纷纸纹纺纻纼纽纾线绀绁绂练组绅细织终绉绊绋绌绍绎经绐绑绒结绔绕绖绗绘给绚绛络绝绞统绠绡绢绣绤绥绦继绨绩绪绫绬续绮绯绰绱绲绳维绵绶绷绸绹绺绻综绽绾绿缀缁缂缃缄缅缆缇缈缉缊缋缌缍缎缏缐缑缒缓缔缕编缗缘缙缚缛缜缝缞缟缠缡缢缣缤缥缦缧缨缩缪缫缬缭缮缯缰缱缲缳缴缵罂网罗罚罢罴羁羟羡翘翙翚耢耧耸耻聂聋职聍联聩聪肃肠肤肷肾肿胀胁胆胜胧胨胪胫胶脉脍脏脐脑脓脔脚脱脶脸腊腌腘腭腻腼腽腾膑臜舆舣舰舱舻艰艳艹艺节芈芗芜芦苁苇苈苋苌苍苎苏苘苹范茎茏茑茔茕茧荆荐荙荚荛荜荞荟荠荡荣荤荥荦荧荨荩荪荫荬荭荮药莅莜莱莲莳莴莶获莸莹莺莼萚萝萤营萦萧萨葱蒇蒉蒋蒌蓝蓟蓠蓣蓥蓦蔷蔹蔺蔼蕲蕴薮藁藓虏虑虚虫虬虮虽虾虿蚀蚁蚂蚕蚝蚬蛊蛎蛏蛮蛰蛱蛲蛳蛴蜕蜗蜡蝇蝈蝉蝎蝼蝾螀螨蟏衅衔补衬衮袄袅袆袜袭袯装裆裈裢裣裤裥褛褴襁襕见观觃规觅视觇览觉觊觋觌觍觎觏觐觑觞触觯詟誉誊讠计订讣认讥讦讧讨让讪讫训议讯记讱讲讳讴讵讶讷许讹论讻讼讽设访诀证诂诃评诅识诇诈诉诊诋诌词诎诏诐译诒诓诔试诖诗诘诙诚诛诜话诞诟诠诡询诣诤该详诧诨诩诪诫诬语诮误诰诱诲诳说诵诶请诸诹诺读诼诽课诿谀谁谂调谄谅谆谇谈谊谋谌谍谎谏谐谑谒谓谔谕谖谗谘谙谚谛谜谝谞谟谠谡谢谣谤谥谦谧谨谩谪谫谬谭谮谯谰谱谲谳谴谵谶谷豮贝贞负贠贡财责贤败账货质贩贪贫贬购贮贯贰贱贲贳贴贵贶贷贸费贺贻贼贽贾贿赀赁赂赃资赅赆赇赈赉赊赋赌赍赎赏赐赑赒赓赔赕赖赗赘赙赚赛赜赝赞赟赠赡赢赣赪赵赶趋趱趸跃跄跖跞践跶跷跸跹跻踊踌踪踬踯蹑蹒蹰蹿躏躜躯车轧轨轩轪轫转轭轮软轰轱轲轳轴轵轶轷轸轹轺轻轼载轾轿辀辁辂较辄辅辆辇辈辉辊辋辌辍辎辏辐辑辒输辔辕辖辗辘辙辚辞辩辫边辽达迁过迈运还这进远违连迟迩迳迹适选逊递逦逻遗遥邓邝邬邮邹邺邻郁郄郏郐郑郓郦郧郸酝酦酰酱酽酾酿释里鉅鉴銮錾钆钇针钉钊钋钌钍钎钏钐钑钒钓钔钕钖钗钘钙钚钛钝钞钟钠钡钢钣钤钥钦钧钨钩钪钫钬钭钮钯钰钱钲钳钴钵钶钷钸钹钺钻钼钽钾钿铀铁铂铃铄铅铆铈铉铊铋铌铍铎铏铐铑铒铓铔铕铖铗铘铙铚铛铜铝铞铟铠铡铢铣铤铥铦铧铨铩铪铫铬铭铮铯铰铱铲铳铴铵银铷铸铹铺铻铼铽链铿销锁锂锃锄锅锆锇锈锉锊锋锌锍锎锏锐锑锒锓锔锕锖锗锘错锚锛锜锝锞锟锠锡锢锣锤锥锦锧锨锩锪锫锬锭键锯锰锱锲锳锴锵锶锷锸锹锺锻锼锽锾锿镀镁镂镃镄镅镆镇镈镉镊镋镌镍镎镏镐镑镒镓镔镕镖镗镘镙镚镛镜镝镞镟镠镡镢镣镤镥镦镧镨镩镪镫镬镭镮镯镰镱镲镳镴镵镶长门闩闪闫闬闭问闯闰闱闲闳间闵闶闷闸闹闺闻闼闽闾闿阀阁阂阃阄阅阆阇阈阉阊阋阌阍阎阏阐阑阒阓阔阕阖阗阘阙阚阛队阳阴阵阶际陆陇陈陉陕陧陨险随隐隶隽难雏雠雳雾霁霉霭靓静靥鞑鞒鞯鞴韦韧韨韩韪韫韬韵页顶顷顸项顺须顼顽顾顿颀颁颂颃预颅领颇颈颉颊颋颌颍颎颏颐频颒颓颔颕颖颗题颙颚颛颜额颞颟颠颡颢颣颤颥颦颧风飏飐飑飒飓飔飕飖飗飘飙飚飞飨餍饤饥饦饧饨饩饪饫饬饭饮饯饰饱饲饳饴饵饶饷饸饹饺饻饼饽饾饿馀馁馂馃馄馅馆馇馈馉馊馋馌馍馎馏馐馑馒馓馔馕马驭驮驯驰驱驲驳驴驵驶驷驸驹驺驻驼驽驾驿骀骁骂骃骄骅骆骇骈骉骊骋验骍骎骏骐骑骒骓骔骕骖骗骘骙骚骛骜骝骞骟骠骡骢骣骤骥骦骧髅髋髌鬓魇魉鱼鱽鱾鱿鲀鲁鲂鲄鲅鲆鲇鲈鲉鲊鲋鲌鲍鲎鲏鲐鲑鲒鲓鲔鲕鲖鲗鲘鲙鲚鲛鲜鲝鲞鲟鲠鲡鲢鲣鲤鲥鲦鲧鲨鲩鲪鲫鲬鲭鲮鲯鲰鲱鲲鲳鲴鲵鲶鲷鲸鲹鲺鲻鲼鲽鲾鲿鳀鳁鳂鳃鳄鳅鳆鳇鳈鳉鳊鳋鳌鳍鳎鳏鳐鳑鳒鳓鳔鳕鳖鳗鳘鳙鳛鳜鳝鳞鳟鳠鳡鳢鳣鸟鸠鸡鸢鸣鸤鸥鸦鸧鸨鸩鸪鸫鸬鸭鸮鸯鸰鸱鸲鸳鸴鸵鸶鸷鸸鸹鸺鸻鸼鸽鸾鸿鹀鹁鹂鹃鹄鹅鹆鹇鹈鹉鹊鹋鹌鹍鹎鹏鹐鹑鹒鹓鹔鹕鹖鹗鹘鹙鹚鹛鹜鹝鹞鹟鹠鹡鹢鹣鹤鹥鹦鹧鹨鹩鹪鹫鹬鹭鹯鹰鹱鹲鹳鹴鹾麦麸黄黉黡黩黪黾鼋鼌鼍鼗鼹齄齐齑齿龀龁龂龃龄龅龆龇龈龉龊龋龌龙龚龛龟", "萬與醜專業叢東絲丟兩嚴喪個爿豐臨為麗舉麼義烏樂喬習鄉書買亂爭於虧雲亙亞產畝親褻嚲億僅僕從侖倉儀們價眾優夥會傴傘偉傳傷倀倫傖偽佇體餘傭僉俠侶僥偵側僑儈儕儂俁儔儼倆儷儉債傾傯僂僨償儻儐儲儺兒兌兗黨蘭關興茲養獸囅內岡冊寫軍農塚馮沖決況凍淨淒涼淩減湊凜幾鳳鳧憑凱擊氹鑿芻劃劉則剛創刪別剗剄劊劌剴劑剮劍剝劇勸辦務勱動勵勁勞勢勳猛勩勻匭匱區醫華協單賣蔔盧鹵臥衛卻巹廠廳曆厲壓厭厙廁廂厴廈廚廄廝縣三參靉靆雙發變敘疊葉號歎嘰籲後嚇呂嗎唚噸聽啟吳嘸囈嘔嚦唄員咼嗆嗚詠哢嚨嚀噝吒諮噅鹹呱響啞噠嘵嗶噦嘩噲嚌噥喲嘜嗊嘮啢嗩唕喚呼嘖嗇囀齧囉嘽嘯噴嘍嚳囁呵噯噓嚶囑嚕劈囂謔團園囪圍圇國圖圓聖壙場阪壞塊堅壇壢壩塢墳墜壟壟壚壘墾坰堊墊埡墶壋塏堖塒塤堝墊垵塹墮壪原牆壯聲殼壺壼處備複夠頭誇夾奪奩奐奮獎奧妝婦媽嫵嫗媯姍薑婁婭嬈嬌孌娛媧嫻嫿嬰嬋嬸媼嬡嬪嬙嬤孫學孿寧寶實寵審憲宮寬賓寢對尋導壽將爾塵嘗堯尷屍盡層屭屜屆屬屢屨嶼歲豈嶇崗峴嶴嵐島嶺嶽崠巋嶨嶧峽嶢嶠崢巒嶗崍嶮嶄嶸嶔崳嶁脊巔鞏巰幣帥師幃帳簾幟帶幀幫幬幘幗冪襆幹並么廣莊慶廬廡庫應廟龐廢廎廩開異棄張彌弳彎彈強歸當錄彠彥徹徑徠禦憶懺憂愾懷態慫憮慪悵愴憐總懟懌戀懇惡慟懨愷惻惱惲悅愨懸慳憫驚懼慘懲憊愜慚憚慣湣慍憤憒願懾憖怵懣懶懍戇戔戲戧戰戩戶紮撲扡執擴捫掃揚擾撫拋摶摳掄搶護報擔擬攏揀擁攔擰撥擇掛摯攣掗撾撻挾撓擋撟掙擠揮撏撈損撿換搗據撚擄摑擲撣摻摜摣攬撳攙擱摟攪攜攝攄擺搖擯攤攖撐攆擷擼攛擻攢敵斂數齋斕鬥斬斷無舊時曠暘曇晝曨顯晉曬曉曄暈暉暫曖劄術樸機殺雜權條來楊榪傑極構樅樞棗櫪梘棖槍楓梟櫃檸檉梔柵標棧櫛櫳棟櫨櫟欄樹棲樣欒棬椏橈楨檔榿橋樺檜槳樁夢檮棶檢欞槨櫝槧欏橢樓欖櫬櫚櫸檟檻檳櫧橫檣櫻櫫櫥櫓櫞簷檁歡歟歐殲歿殤殘殞殮殫殯毆毀轂畢斃氈毿氌氣氫氬氳匯漢汙湯洶遝溝沒灃漚瀝淪滄渢溈滬濔濘淚澩瀧瀘濼瀉潑澤涇潔灑窪浹淺漿澆湞溮濁測澮濟瀏滻渾滸濃潯濜塗湧濤澇淶漣潿渦溳渙滌潤澗漲澀澱淵淥漬瀆漸澠漁瀋滲溫遊灣濕潰濺漵漊潷滾滯灩灄滿瀅濾濫灤濱灘澦濫瀠瀟瀲濰潛瀦瀾瀨瀕灝滅燈靈災燦煬爐燉煒熗點煉熾爍爛烴燭煙煩燒燁燴燙燼熱煥燜燾煆糊退溜愛爺牘犛牽犧犢強犬狀獷獁猶狽麅獮獰獨狹獅獪猙獄猻獫獵獼玀豬貓蝟獻獺璣璵瑒瑪瑋環現瑲璽瑉玨琺瓏璫琿璡璉瑣瓊瑤璦璿瓔瓚甕甌電畫暢佘疇癤療瘧癘瘍鬁瘡瘋皰屙癰痙癢瘂癆瘓癇癡癉瘮瘞瘺癟癱癮癭癩癬癲臒皚皺皸盞鹽監蓋盜盤瞘眥矓著睜睞瞼瞶瞞矚矯磯礬礦碭碼磚硨硯碸礪礱礫礎硜矽碩硤磽磑礄確鹼礙磧磣堿镟滾禮禕禰禎禱禍稟祿禪離禿稈種積稱穢穠穭稅穌穩穡窮竊竅窯竄窩窺竇窶豎競篤筍筆筧箋籠籩築篳篩簹箏籌簽簡籙簀篋籜籮簞簫簣簍籃籬籪籟糴類秈糶糲粵糞糧糝餱緊縶糸糾紆紅紂纖紇約級紈纊紀紉緯紜紘純紕紗綱納紝縱綸紛紙紋紡紵紖紐紓線紺絏紱練組紳細織終縐絆紼絀紹繹經紿綁絨結絝繞絰絎繪給絢絳絡絕絞統綆綃絹繡綌綏絛繼綈績緒綾緓續綺緋綽緔緄繩維綿綬繃綢綯綹綣綜綻綰綠綴緇緙緗緘緬纜緹緲緝縕繢緦綞緞緶線緱縋緩締縷編緡緣縉縛縟縝縫縗縞纏縭縊縑繽縹縵縲纓縮繆繅纈繚繕繒韁繾繰繯繳纘罌網羅罰罷羆羈羥羨翹翽翬耮耬聳恥聶聾職聹聯聵聰肅腸膚膁腎腫脹脅膽勝朧腖臚脛膠脈膾髒臍腦膿臠腳脫腡臉臘醃膕齶膩靦膃騰臏臢輿艤艦艙艫艱豔艸藝節羋薌蕪蘆蓯葦藶莧萇蒼苧蘇檾蘋範莖蘢蔦塋煢繭荊薦薘莢蕘蓽蕎薈薺蕩榮葷滎犖熒蕁藎蓀蔭蕒葒葤藥蒞蓧萊蓮蒔萵薟獲蕕瑩鶯蓴蘀蘿螢營縈蕭薩蔥蕆蕢蔣蔞藍薊蘺蕷鎣驀薔蘞藺藹蘄蘊藪槁蘚虜慮虛蟲虯蟣雖蝦蠆蝕蟻螞蠶蠔蜆蠱蠣蟶蠻蟄蛺蟯螄蠐蛻蝸蠟蠅蟈蟬蠍螻蠑螿蟎蠨釁銜補襯袞襖嫋褘襪襲襏裝襠褌褳襝褲襇褸襤繈襴見觀覎規覓視覘覽覺覬覡覿覥覦覯覲覷觴觸觶讋譽謄訁計訂訃認譏訐訌討讓訕訖訓議訊記訒講諱謳詎訝訥許訛論訩訟諷設訪訣證詁訶評詛識詗詐訴診詆謅詞詘詔詖譯詒誆誄試詿詩詰詼誠誅詵話誕詬詮詭詢詣諍該詳詫諢詡譸誡誣語誚誤誥誘誨誑說誦誒請諸諏諾讀諑誹課諉諛誰諗調諂諒諄誶談誼謀諶諜謊諫諧謔謁謂諤諭諼讒諮諳諺諦謎諞諝謨讜謖謝謠謗諡謙謐謹謾謫譾謬譚譖譙讕譜譎讞譴譫讖穀豶貝貞負貟貢財責賢敗賬貨質販貪貧貶購貯貫貳賤賁貰貼貴貺貸貿費賀貽賊贄賈賄貲賃賂贓資賅贐賕賑賚賒賦賭齎贖賞賜贔賙賡賠賧賴賵贅賻賺賽賾贗贊贇贈贍贏贛赬趙趕趨趲躉躍蹌蹠躒踐躂蹺蹕躚躋踴躊蹤躓躑躡蹣躕躥躪躦軀車軋軌軒軑軔轉軛輪軟轟軲軻轤軸軹軼軤軫轢軺輕軾載輊轎輈輇輅較輒輔輛輦輩輝輥輞輬輟輜輳輻輯轀輸轡轅轄輾轆轍轔辭辯辮邊遼達遷過邁運還這進遠違連遲邇逕跡適選遜遞邐邏遺遙鄧鄺鄔郵鄒鄴鄰鬱郤郟鄶鄭鄆酈鄖鄲醞醱醯醬釅釃釀釋裡钜鑒鑾鏨釓釔針釘釗釙釕釷釺釧釤鈒釩釣鍆釹鍚釵鈃鈣鈈鈦鈍鈔鐘鈉鋇鋼鈑鈐鑰欽鈞鎢鉤鈧鈁鈥鈄鈕鈀鈺錢鉦鉗鈷缽鈳鉕鈽鈸鉞鑽鉬鉭鉀鈿鈾鐵鉑鈴鑠鉛鉚鈰鉉鉈鉍鈮鈹鐸鉶銬銠鉺鋩錏銪鋮鋏鋣鐃銍鐺銅鋁銱銦鎧鍘銖銑鋌銩銛鏵銓鎩鉿銚鉻銘錚銫鉸銥鏟銃鐋銨銀銣鑄鐒鋪鋙錸鋱鏈鏗銷鎖鋰鋥鋤鍋鋯鋨鏽銼鋝鋒鋅鋶鉲鐧銳銻鋃鋟鋦錒錆鍺鍩錯錨錛錡鍀錁錕錩錫錮鑼錘錐錦鑕鍁錈鍃錇錟錠鍵鋸錳錙鍥鍈鍇鏘鍶鍔鍤鍬鍾鍛鎪鍠鍰鎄鍍鎂鏤鎡鐨鋂鏌鎮鎛鎘鑷钂鐫鎳錼鎦鎬鎊鎰鎵鑌鎔鏢鏜鏝鏍鏰鏞鏡鏑鏃鏇鏐鐔钁鐐鏷鑥鐓鑭鐠鑹鏹鐙鑊鐳鐶鐲鐮鐿鑔鑣鑞鑱鑲長門閂閃閆閈閉問闖閏闈閑閎間閔閌悶閘鬧閨聞闥閩閭闓閥閣閡閫鬮閱閬闍閾閹閶鬩閿閽閻閼闡闌闃闠闊闋闔闐闒闕闞闤隊陽陰陣階際陸隴陳陘陝隉隕險隨隱隸雋難雛讎靂霧霽黴靄靚靜靨韃鞽韉韝韋韌韍韓韙韞韜韻頁頂頃頇項順須頊頑顧頓頎頒頌頏預顱領頗頸頡頰頲頜潁熲頦頤頻頮頹頷頴穎顆題顒顎顓顏額顳顢顛顙顥纇顫顬顰顴風颺颭颮颯颶颸颼颻飀飄飆飆飛饗饜飣饑飥餳飩餼飪飫飭飯飲餞飾飽飼飿飴餌饒餉餄餎餃餏餅餑餖餓餘餒餕餜餛餡館餷饋餶餿饞饁饃餺餾饈饉饅饊饌饢馬馭馱馴馳驅馹駁驢駔駛駟駙駒騶駐駝駑駕驛駘驍罵駰驕驊駱駭駢驫驪騁驗騂駸駿騏騎騍騅騌驌驂騙騭騤騷騖驁騮騫騸驃騾驄驏驟驥驦驤髏髖髕鬢魘魎魚魛魢魷魨魯魴魺鮁鮃鯰鱸鮋鮓鮒鮊鮑鱟鮍鮐鮭鮚鮳鮪鮞鮦鰂鮜鱠鱭鮫鮮鮺鯗鱘鯁鱺鰱鰹鯉鰣鰷鯀鯊鯇鮶鯽鯒鯖鯪鯕鯫鯡鯤鯧鯝鯢鯰鯛鯨鯵鯴鯔鱝鰈鰏鱨鯷鰮鰃鰓鱷鰍鰒鰉鰁鱂鯿鰠鼇鰭鰨鰥鰩鰟鰜鰳鰾鱈鱉鰻鰵鱅鰼鱖鱔鱗鱒鱯鱤鱧鱣鳥鳩雞鳶鳴鳲鷗鴉鶬鴇鴆鴣鶇鸕鴨鴞鴦鴒鴟鴝鴛鴬鴕鷥鷙鴯鴰鵂鴴鵃鴿鸞鴻鵐鵓鸝鵑鵠鵝鵒鷳鵜鵡鵲鶓鵪鶤鵯鵬鵮鶉鶊鵷鷫鶘鶡鶚鶻鶖鶿鶥鶩鷊鷂鶲鶹鶺鷁鶼鶴鷖鸚鷓鷚鷯鷦鷲鷸鷺鸇鷹鸌鸏鸛鸘鹺麥麩黃黌黶黷黲黽黿鼂鼉鞀鼴齇齊齏齒齔齕齗齟齡齙齠齜齦齬齪齲齷龍龔龕龜", "丟並乾亂亙亞伕佇佈佔佘併來侖侶侷俁係俠倀倆倉個們倖倣倫偉側偵偸偺偽傑傖傘備傚傢傭傯傳傴債傷傾僂僅僉僑僕僞僥僨僱價儀儂億儅儈儉儐儔儕儘償優儲儷儸儹儺儻儼兇兌兒兗內兩冊冪凃凍凜凟処凱凴別刪剄則剋剗剛剝剮剴創剷劃劄劇劉劊劌劍劑劒勁動勗務勛勝勞勢勣勦勩勱勳勵勸勻匭匯匱匲匳匵區協卹卻厙厛厠厤厭厰厲厴參叢吒吳呂咼員哢唄唕唚唸問啓啗啞啟啢啣喒喚喦喪喫喬單喲嗆嗇嗊嗎嗚嗩嗶嘆嘍嘔嘖嘗嘜嘩嘮嘯嘰嘵嘸嘽噁噅噓噝噠噥噦噯噲噴噸噹嚀嚇嚌嚐嚕嚙嚥嚦嚨嚮嚲嚳嚴嚶嚻囀囁囂囅囈囉囌囑囘囪囬囯圇國圍園圓圖團坰垵垻埡埰執堅堊堖堝堦堯報場堿塊塋塏塒塗塚塢塤塲塵塹塼墊墜墝墮墰墳墶墻墾壇壋壎壓壘壙壚壜壞壟壠壢壩壪壯壺壼壽夀夠夢夥夾奐奧奩奪奮妝姍姦姪娛娬婁婦婬婭媧媮媯媼媽嫋嫗嫵嫺嫻嫿嬀嬈嬋嬌嬙嬝嬡嬤嬪嬭嬰嬸嬾孃孌孫學孿宮寢實寧審寫寬寵寶尅將專尋對導尲尷屆屍屓屜屢層屨屬屭岡峴島峽崍崐崑崗崙崠崢崬崳嵐嵗嶁嶄嶇嶔嶗嶠嶢嶧嶨嶮嶴嶸嶺嶼嶽巋巒巔巖巰巹帥師帳帶幀幃幗幘幟幣幫幬幱幹幾庫廁廂廄廈廎廕廚廝廟廠廡廢廣廩廬廳廻廼弔弳張強彆彈彊彌彎彙彜彞彠彥彫彿後徑從徠復徬徴徵徹恆恥悅悵悶悽惡惱惲惻愛愜愨愴愷愾慄慇態慍慘慙慚慟慣慤慪慫慮慳慴慶慼慾憂憊憐憑憒憖憚憤憫憮憲憶懇應懌懍懕懞懟懣懨懲懶懷懸懺懼懽懾戀戇戔戧戩戯戰戲戶扡拋挾捨捫捲掃掄掗掙掛採揀揚換揮揹搆搇損搖搗搶搾摑摜摟摣摯摳摶摺摻撈撏撐撓撚撟撣撥撫撲撳撻撾撿擁擄擇擊擋擔擕據擠擡擣擧擬擯擰擱擲擴擷擺擻擼擾攄攆攏攔攖攙攛攜攝攢攣攤攩攪攬攷敍敗敘敭敵數敺斂斃斕斬斷於旂昇時晉晝暈暉暘暢暫暱曄曆曇曉曏曖曠曡曨曬書會朧東枴柵柺桿梔梘條梟梱棄棖棗棟棧棬棲棶椏楊楓楨業極榦榪榮榿槃構槍槓槧槨槳槼樁樂樅樑樓標樞樣樷樸樹樺橈橋機橢橫橰檁檉檜檟檢檣檮檯檳檸檻檾櫂櫃櫓櫚櫛櫝櫞櫟櫥櫧櫨櫪櫫櫬櫳櫸櫺櫻欄權欏欑欒欖欞欽歎歐歗歛歟歡歲歷歸歿殘殞殤殫殮殯殲殺殼毀毆毉毧毬毿氂氈氊氌氣氫氬氳氹氾汎汙汚決沍沒沖況洩洶浹涇涖涼淒淚淥淨淩淪淵淶淺渙減渢渦測渾湊湞湣湧湯溈準溝溫溮溳溼滄滅滌滎滙滬滯滲滷滸滻滾滿漁漊漚漢漣漬漲漵漸漿潁潑潔潙潛潟潤潯潰潷潿澀澁澂澆澇澗澠澤澦澩澮澱濁濃濔濕濘濛濜濟濤濫濬濰濱濶濺濼濾瀅瀆瀉瀋瀏瀕瀘瀝瀟瀠瀦瀧瀨瀰瀲瀾灃灄灑灕灘灝灣灤灧灩災炤為烏烴無煆煇煉煒煖煙煢煥煩煬熒熗熱熲熾燁燄燈燉燐燒燙燜營燦燬燭燴燻燼燾燿爍爐爗爛爭爲爺爾爿牀牆牋牐牘牴牽犖犛犢犧狀狹狽猙猶猻獁獃獄獅獎獨獪獫獮獰獲獵獷獸獺獻獼玀玆玨珮現琍琯琺琿瑉瑋瑒瑣瑤瑩瑪瑯瑲璉璡璣璦璫環璵璽璿瓊瓏瓔瓚甌甎甕甖產産甦甯畝畢畫異畱當疇疊痙痠痺瘂瘉瘋瘍瘓瘞瘡瘧瘮瘺瘻療癆癇癉癒癘癟癡癢癤癥癧癩癬癭癮癰癱癲發皚皰皸皺盃盜盞盡監盤盧盪眎眡眥眾睏睜睞瞘瞞瞼矇矓矚矯矽砲硃硜硤硨硯硶碩碭碸確碼磐磑磚磣磧磯磽礄礎礙礦礪礫礬礮礱祐祕祿禍禎禕禦禪禮禰禱禿秈稅稈稜稟稭種稱穀穌積穎穠穡穢穨穩穫穭窩窪窮窯窰窶窺竄竅竇竈竊竝竪競筆筍筧箇箋箏箠節範築篋篛篠篤篩篳簀簍簑簞簡簣簫簷簹簽簾籃籌籐籙籜籟籠籢籤籥籩籪籬籮籲粧粬粵糝糞糢糧糰糲糴糶糸糾紀紂約紅紆紇紈紉紋納紐紓純紕紖紗紘紙級紛紜紝紡紥紮細紱紲紳紵紹紺紼紿絀終絃組絆絍絎絏結絕絛絝絞絡絢給絨絰統絲絳絹綁綃綆綈綉綌綏綑經綜綞綠綢綣綫綬維綯綰綱網綳綴綵綸綹綺綻綽綾綿緄緇緊緋緍緒緓緔緗緘緙線緜緝緞締緡緣緤緦編緩緬緯緱緲練緶緹緻緼縂縈縉縊縋縐縑縕縗縚縛縝縞縟縣縧縫縭縮縯縱縲縴縵縶縷縹總績繃繅繆繈繒織繕繖繙繚繞繡繢繦繩繪繫繭繮繯繰繳繹繼繽繾纇纈纊續纍纏纓纖纘纜缽罈罋罌罎罏罰罵罷罸羅羆羈羋羢羥羨義羶習翬翹翺翽耑耡耬耮聖聞聯聰聲聳聵聶職聹聼聽聾肅脅脇脈脛脣脩脫脹腎腖腡腦腫腳腸膁膃膕膚膠膩膽膾膿臉臍臏臒臘臚臟臠臢臥臨臯臺與興舉舊舖舘艙艢艣艤艦艪艫艱艷艸芻苧茲荊莊莖莢莧華菴菸萇萊萬萵葉葒著葠葤葦葯葷蒐蒓蒔蒞蒼蓀蓆蓋蓡蓧蓮蓯蓴蓽蔆蔔蔞蔣蔥蔦蔭蔴蕁蕆蕎蕒蕓蕕蕘蕢蕩蕪蕭蕷薈薊薌薑薔薘薟薦薩薰薺藍藎藝藥藪藶藹藺蘀蘄蘆蘇蘊蘋蘚蘞蘢蘭蘺蘿處虛虜號虧虯蛺蛻蜆蝕蝟蝦蝨蝸螄螘螞螢螻螿蟄蟈蟎蟣蟬蟯蟲蟶蟻蠅蠆蠍蠐蠑蠔蠟蠣蠨蠱蠶蠻衆衊術衚衛衝衞衹袞裊裌裏補裝裡製複褌褘褲褳褸褻襆襇襍襏襖襝襠襤襪襯襲襴覈見覎規覓覔視覘覜覡覥覦親覬覯覰覲覷覺覻覽覿觀觝觴觶觸訁訂訃計訊訌討訏訐訒訓訕訖託記訛訝訟訢訣訥訦訩訪設許訴訶診註証詁詆詎詐詒詔評詖詗詘詛詞詠詡詢詣試詩詫詬詭詮詰話該詳詵詼詾詿誄誅誆誇誌認誑誒誕誘誚語誠誡誣誤誥誦誨說説誰課誶誹誼調諂諄談諉請諍諏諑諒論諗諛諜諝諞諡諢諤諦諧諫諭諮諱諳諶諷諸諺諼諾謀謁謂謄謅謊謎謐謔謖謗謙謚講謝謠謨謫謬謳謹謾譁譆證譌譎譏譖識譙譚譜譟譫譭譯議譴護譸譽譾讀讁讅變讋讌讎讐讒讓讕讖讚讛讜讞谿豈豎豐豔豬豶貍貓貝貞貟負財貢貧貨販貪貫責貯貰貲貳貴貶買貸貺費貼貽貿賀賁賂賃賄賅資賈賉賊賍賑賒賓賔賕賙賚賛賜賞賠賡賢賣賤賦賧質賫賬賭賮賴賵賸賺賻購賽賾贄贅贇贈贊贋贍贏贐贓贔贖贗贛贜赬趕趙趨趲跡跼踐踡踴蹌蹕蹟蹠蹣蹤蹺躂躉躊躋躍躑躒躓躕躚躡躥躦躪躰軀軃車軋軌軍軑軒軔軛軟軤軫軲軸軹軺軻軼軾較輅輇輈載輊輒輓輔輕輛輜輝輞輟輥輦輩輪輬輭輯輳輸輻輼輾輿轀轂轄轅轆轉轍轎轔轟轡轢轤辤辦辭辮辯農辳迆迴迺逕這連週進遊運過達違遙遜遝遞遠適遲遷選遺遼邁還邇邊邏邐郃郟郤郵鄆鄉鄒鄔鄕鄖鄘鄧鄭鄰鄲鄴鄶鄺酈酧醃醖醜醞醫醬醯醱醻醼釀釁釃釅釋釐釓釔釕釗釘釙針釣釤釦釧釩釬釵釷釹釺鈀鈁鈃鈄鈅鈈鈉鈍鈎鈐鈑鈒鈔鈕鈞鈡鈣鈥鈦鈧鈮鈰鈳鈴鈷鈸鈹鈺鈽鈾鈿鉀鉄鉅鉆鉈鉉鉋鉍鉑鉕鉗鉚鉛鉞鉢鉤鉦鉬鉭鉲鉶鉸鉺鉻鉿銀銃銅銍銑銓銕銖銘銚銛銜銠銣銥銦銨銩銪銫銬銱銲銳銷銹銻銼鋁鋂鋃鋅鋇鋌鋏鋒鋙鋜鋝鋟鋣鋤鋥鋦鋨鋩鋪鋮鋯鋰鋱鋶鋸鋻鋼錁錄錆錇錈錏錐錒錕錘錙錚錛錟錠錡錢錦錨錩錫錮錯錳錶錸錼鍀鍁鍃鍆鍇鍈鍊鍋鍍鍔鍘鍚鍛鍠鍤鍥鍩鍫鍬鍰鍵鍶鍺鍼鍾鎂鎄鎇鎊鎋鎔鎖鎘鎚鎛鎡鎢鎣鎦鎧鎩鎪鎬鎮鎰鎲鎳鎵鎸鎿鏃鏇鏈鏌鏍鏐鏑鏗鏘鏚鏜鏝鏞鏟鏡鏢鏤鏨鏰鏵鏷鏹鏽鐃鐋鐐鐒鐓鐔鐘鐙鐝鐠鐦鐧鐨鐫鐮鐲鐳鐵鐶鐸鐺鐿鑄鑊鑌鑑鑒鑔鑕鑛鑞鑠鑣鑤鑥鑪鑭鑰鑱鑲鑷鑹鑼鑽鑾鑿钁钂钜镟長門閂閃閆閈閉開閌閎閏閑閒間閔閘閙閡関閣閤閥閨閩閫閬閭閱閲閶閹閻閼閽閾閿闃闆闈闊闋闌闍闐闒闓闔闕闖闚關闞闠闡闢闤闥阬阯陘陝陞陣陰陳陸陽隂隄隉隊階隕隖際隣隨險隱隴隷隸隻雋雖雙雛雜雞離難雲電霑霛霤霧霽靂靄靆靈靉靚靜靣靦靨靭鞀鞉鞏鞦鞽韁韃韆韉韋韌韍韓韙韜韝韞韤韻響頁頂頃項順頇須頊頌頎頏預頑頒頓頗領頜頡頤頦頫頭頮頰頲頴頷頸頹頻頽顆題額顎顏顒顓顔願顙顛類顢顥顧顫顬顯顰顱顳顴風颭颮颯颱颳颶颸颺颻颼飀飃飄飆飇飈飛飢飣飥飩飪飫飭飯飲飴飼飽飾飿餃餄餅餉養餌餎餏餑餒餓餕餖餘餚餛餜餞餡館餱餳餵餶餷餺餼餽餾餿饁饃饅饈饉饊饋饌饑饒饗饜饝饞饢馬馭馮馱馳馴馹駁駐駑駒駔駕駘駙駛駝駟駡駢駭駮駰駱駸駿騁騂騅騌騍騎騏騐騖騗騙騣騤騫騭騮騰騶騷騸騾驀驁驂驃驄驅驊驌驍驏驕驗驘驚驛驟驢驤驥驦驪驫骾髏髒體髕髖髩髮鬁鬆鬍鬚鬢鬥鬦鬧鬨鬩鬭鬮鬱魎魘魚魛魢魨魯魴魷魺鮁鮃鮊鮋鮌鮍鮎鮐鮑鮒鮓鮚鮜鮞鮦鮪鮫鮭鮮鮳鮶鮷鮺鯀鯁鯇鯉鯊鯒鯔鯕鯖鯗鯛鯝鯡鯢鯤鯧鯨鯪鯫鯰鯴鯵鯷鯽鯿鰁鰂鰃鰈鰉鰌鰍鰏鰐鰒鰓鰛鰜鰟鰠鰣鰥鰨鰩鰭鰮鰱鰲鰳鰵鰷鰹鰺鰻鰼鰾鱂鱅鱈鱉鱒鱓鱔鱖鱗鱘鱝鱟鱠鱣鱤鱧鱨鱭鱯鱷鱸鱺鳥鳧鳩鳲鳳鳴鳶鴆鴇鴉鴒鴕鴛鴝鴞鴟鴣鴦鴨鴬鴯鴰鴴鴻鴿鵂鵃鵐鵑鵒鵓鵜鵝鵞鵠鵡鵪鵬鵮鵯鵲鵶鵷鵾鶇鶉鶊鶓鶖鶘鶚鶡鶤鶥鶩鶬鶯鶲鶴鶹鶺鶻鶼鶿鷀鷁鷂鷄鷊鷓鷖鷗鷙鷚鷥鷦鷫鷯鷰鷲鷳鷴鷸鷹鷺鷼鸇鸌鸎鸏鸕鸘鸚鸛鸝鸞鹵鹹鹺鹼鹽麅麗麥麩麪麯麴麵麼麽黃黌點黨黲黴黶黷黽黿鼂鼇鼈鼉鼕鼴齇齊齋齎齏齒齔齕齗齙齜齟齠齡齣齦齧齪齬齲齶齷龍龐龔龕龜", "丢并干乱亘亚夫伫布占畲并来仑侣局俣系侠伥俩仓个们幸仿伦伟侧侦偷咱伪杰伧伞备效家佣偬传伛债伤倾偻仅佥侨仆伪侥偾雇价仪侬亿当侩俭傧俦侪尽偿优储俪罗攒傩傥俨凶兑儿兖内两册幂涂冻凛渎处凯凭别删刭则克刬刚剥剐剀创铲划札剧刘刽刿剑剂剑劲动勖务勋胜劳势绩剿勚劢勋励劝匀匦汇匮奁奁椟区协恤却厍厅厕历厌厂厉厣参丛咤吴吕呙员咔呗唣吣念问启啖哑启唡衔咱唤岩丧吃乔单哟呛啬唝吗呜唢哔叹喽呕啧尝唛哗唠啸叽哓呒啴恶咴嘘咝哒哝哕嗳哙喷吨当咛吓哜尝噜啮咽呖咙向亸喾严嘤嚣啭嗫嚣冁呓啰苏嘱回囱回国囵国围园圆图团垧埯坝垭采执坚垩垴埚阶尧报场碱块茔垲埘涂冢坞埙场尘堑砖垫坠硗堕坛坟垯墙垦坛垱埙压垒圹垆坛坏垄垄坜坝塆壮壶壸寿寿够梦伙夹奂奥奁夺奋妆姗奸侄娱妩娄妇淫娅娲偷妫媪妈袅妪妩娴娴婳妫娆婵娇嫱袅嫒嬷嫔奶婴婶懒娘娈孙学孪宫寝实宁审写宽宠宝克将专寻对导尴尴届尸屃屉屡层屦属屃冈岘岛峡崃昆昆岗仑岽峥岽嵛岚岁嵝崭岖嵚崂峤峣峄峃崄岙嵘岭屿岳岿峦巅岩巯卺帅师帐带帧帏帼帻帜币帮帱襕干几库厕厢厩厦庼荫厨厮庙厂庑废广廪庐厅回乃吊弪张强别弹强弥弯汇彝彝彟彦雕佛后径从徕复彷征征彻恒耻悦怅闷凄恶恼恽恻爱惬悫怆恺忾栗殷态愠惨惭惭恸惯悫怄怂虑悭慑庆戚欲忧惫怜凭愦慭惮愤悯怃宪忆恳应怿懔恹蒙怼懑恹惩懒怀悬忏惧欢慑恋戆戋戗戬戏战戏户扦抛挟舍扪卷扫抡挜挣挂采拣扬换挥背构揿损摇捣抢榨掴掼搂揸挚抠抟折掺捞挦撑挠捻挢掸拨抚扑揿挞挝捡拥掳择击挡担携据挤抬捣举拟摈拧搁掷扩撷摆擞撸扰摅撵拢拦撄搀撺携摄攒挛摊挡搅揽考叙败叙扬敌数驱敛毙斓斩断于旗升时晋昼晕晖旸畅暂昵晔历昙晓向暧旷叠昽晒书会胧东拐栅拐杆栀枧条枭捆弃枨枣栋栈桊栖梾桠杨枫桢业极干杩荣桤盘构枪杠椠椁桨规桩乐枞梁楼标枢样丛朴树桦桡桥机椭横槔檩柽桧槚检樯梼台槟柠槛苘棹柜橹榈栉椟橼栎橱槠栌枥橥榇栊榉棂樱栏权椤攒栾榄棂钦叹欧啸敛欤欢岁历归殁残殒殇殚殓殡歼杀壳毁殴医绒球毵牦毡毡氇气氢氩氲凼泛泛污污决冱没冲况泄汹浃泾莅凉凄泪渌净凌沦渊涞浅涣减沨涡测浑凑浈愍涌汤沩准沟温浉涢湿沧灭涤荥汇沪滞渗卤浒浐滚满渔溇沤汉涟渍涨溆渐浆颍泼洁沩潜舄润浔溃滗涠涩涩澄浇涝涧渑泽滪泶浍淀浊浓沵湿泞蒙浕济涛滥浚潍滨阔溅泺滤滢渎泻渖浏濒泸沥潇潆潴泷濑弥潋澜沣滠洒漓滩灏湾滦滟滟灾照为乌烃无煅辉炼炜暖烟茕焕烦炀荧炝热颎炽烨焰灯炖磷烧烫焖营灿毁烛烩熏烬焘耀烁炉烨烂争为爷尔丬床墙笺闸牍抵牵荦牦犊牺状狭狈狰犹狲犸呆狱狮奖独狯猃狝狞获猎犷兽獭献猕猡兹珏佩现璃管珐珲珉玮玚琐瑶莹玛琅玱琏琎玑瑷珰环玙玺璇琼珑璎瓒瓯砖瓮罂产产苏宁亩毕画异留当畴迭痉酸痹痖愈疯疡痪瘗疮疟瘆瘘瘘疗痨痫瘅愈疠瘪痴痒疖症疬癞癣瘿瘾痈瘫癫发皑疱皲皱杯盗盏尽监盘卢荡视视眦众困睁睐眍瞒睑蒙眬瞩矫硅炮朱硁硖砗砚碜硕砀砜确码盘硙砖碜碛矶硗硚础碍矿砺砾矾炮砻佑秘禄祸祯祎御禅礼祢祷秃籼税秆棱禀秸种称谷稣积颖秾穑秽颓稳获稆窝洼穷窑窑窭窥窜窍窦灶窃并竖竞笔笋笕个笺筝棰节范筑箧箬筱笃筛筚箦篓蓑箪简篑箫檐筜签帘篮筹藤箓箨籁笼奁签钥笾簖篱箩吁妆曲粤糁粪模粮团粝籴粜纟纠纪纣约红纡纥纨纫纹纳纽纾纯纰纼纱纮纸级纷纭纴纺扎扎细绂绁绅纻绍绀绋绐绌终弦组绊纴绗绁结绝绦绔绞络绚给绒绖统丝绛绢绑绡绠绨绣绤绥捆经综缍绿绸绻线绶维绹绾纲网绷缀彩纶绺绮绽绰绫绵绲缁紧绯缗绪绬绱缃缄缂线绵缉缎缔缗缘绁缌编缓缅纬缑缈练缏缇致缊总萦缙缢缒绉缣缊缞绦缚缜缟缛县绦缝缡缩演纵缧纤缦絷缕缥总绩绷缫缪襁缯织缮伞翻缭绕绣缋襁绳绘系茧缰缳缲缴绎继缤缱颣缬纩续累缠缨纤缵缆钵坛瓮罂坛垆罚骂罢罚罗罴羁芈绒羟羡义膻习翚翘翱翙端锄耧耢圣闻联聪声耸聩聂职聍听听聋肃胁胁脉胫唇修脱胀肾胨脶脑肿脚肠肷腽腘肤胶腻胆脍脓脸脐膑癯腊胪脏脔臜卧临皋台与兴举旧铺馆舱樯橹舣舰橹舻艰艳艹刍苎兹荆庄茎荚苋华庵烟苌莱万莴叶荭着参荮苇药荤搜莼莳莅苍荪席盖参莜莲苁莼荜菱卜蒌蒋葱茑荫麻荨蒇荞荬芸莸荛蒉荡芜萧蓣荟蓟芗姜蔷荙莶荐萨熏荠蓝荩艺药薮苈蔼蔺萚蕲芦苏蕴苹藓蔹茏兰蓠萝处虚虏号亏虬蛱蜕蚬蚀猬虾虱蜗蛳蚁蚂萤蝼螀蛰蝈螨虮蝉蛲虫蛏蚁蝇虿蝎蛴蝾蚝蜡蛎蟏蛊蚕蛮众蔑术胡卫冲卫只衮袅夹里补装里制复裈袆裤裢褛亵幞裥杂袯袄裣裆褴袜衬袭襕核见觃规觅觅视觇眺觋觍觎亲觊觏觑觐觑觉觑览觌观抵觞觯触讠订讣计讯讧讨吁讦讱训讪讫托记讹讶讼欣诀讷谌讻访设许诉诃诊注证诂诋讵诈诒诏评诐诇诎诅词咏诩询诣试诗诧诟诡诠诘话该详诜诙讻诖诔诛诓夸志认诳诶诞诱诮语诚诫诬误诰诵诲说说谁课谇诽谊调谄谆谈诿请诤诹诼谅论谂谀谍谞谝谥诨谔谛谐谏谕咨讳谙谌讽诸谚谖诺谋谒谓誊诌谎谜谧谑谡谤谦谥讲谢谣谟谪谬讴谨谩哗嘻证讹谲讥谮识谯谭谱噪谵毁译议谴护诪誉谫读谪审变詟燕雠雠谗让谰谶赞呓谠谳溪岂竖丰艳猪豮狸猫贝贞贠负财贡贫货贩贪贯责贮贳赀贰贵贬买贷贶费贴贻贸贺贲赂赁贿赅资贾恤贼赃赈赊宾宾赇赒赉赞赐赏赔赓贤卖贱赋赕质赍账赌赆赖赗剩赚赙购赛赜贽赘赟赠赞赝赡赢赆赃赑赎赝赣赃赪赶赵趋趱迹局践蜷踊跄跸迹跖蹒踪跷跶趸踌跻跃踯跞踬蹰跹蹑蹿躜躏体躯亸车轧轨军轪轩轫轭软轷轸轱轴轵轺轲轶轼较辂辁辀载轾辄挽辅轻辆辎辉辋辍辊辇辈轮辌软辑辏输辐辒辗舆辒毂辖辕辘转辙轿辚轰辔轹轳辞办辞辫辩农农迤回乃径这连周进游运过达违遥逊沓递远适迟迁选遗辽迈还迩边逻逦合郏郄邮郓乡邹邬乡郧墉邓郑邻郸邺郐邝郦酬腌酝丑酝医酱酰酦酬燕酿衅酾酽释厘钆钇钌钊钉钋针钓钐扣钏钒焊钗钍钕钎钯钫钘钭钥钚钠钝钩钤钣钑钞钮钧钟钙钬钛钪铌铈钶铃钴钹铍钰钸铀钿钾铁巨钻铊铉刨铋铂钷钳铆铅钺钵钩钲钼钽锎铏铰铒铬铪银铳铜铚铣铨铁铢铭铫铦衔铑铷铱铟铵铥铕铯铐铞焊锐销锈锑锉铝镅锒锌钡铤铗锋铻镯锊锓铘锄锃锔锇铓铺铖锆锂铽锍锯鉴钢锞录锖锫锩铔锥锕锟锤锱铮锛锬锭锜钱锦锚锠锡锢错锰表铼镎锝锨锪钔锴锳炼锅镀锷铡钖锻锽锸锲锘锹锹锾键锶锗针钟镁锿镅镑辖镕锁镉锤镈镃钨蓥镏铠铩锼镐镇镒镋镍镓镌镎镞旋链镆镙镠镝铿锵戚镗镘镛铲镜镖镂錾镚铧镤镪锈铙铴镣铹镦镡钟镫镢镨锎锏镄镌镰镯镭铁镮铎铛镱铸镬镔鉴鉴镲锧矿镴铄镳刨镥炉镧钥镵镶镊镩锣钻銮凿镢镋鉅碹长门闩闪闫闬闭开闶闳闰闲闲间闵闸闹阂关阁合阀闺闽阃阆闾阅阅阊阉阎阏阍阈阌阒板闱阔阕阑阇阗阘闿阖阙闯窥关阚阓阐辟阛闼坑址陉陕升阵阴陈陆阳阴堤陧队阶陨坞际邻随险隐陇隶隶只隽虽双雏杂鸡离难云电沾灵溜雾霁雳霭叇灵叆靓静面腼靥韧鼗鼗巩秋鞒缰鞑千鞯韦韧韨韩韪韬鞴韫袜韵响页顶顷项顺顸须顼颂颀颃预顽颁顿颇领颌颉颐颏俯头颒颊颋颕颔颈颓频颓颗题额颚颜颙颛颜愿颡颠类颟颢顾颤颥显颦颅颞颧风飐飑飒台刮飓飔扬飖飕飗飘飘飙飙飙飞饥饤饦饨饪饫饬饭饮饴饲饱饰饳饺饸饼饷养饵饹饻饽馁饿馂饾余肴馄馃饯馅馆糇饧喂馉馇馎饩馈馏馊馌馍馒馐馑馓馈馔饥饶飨餍馍馋馕马驭冯驮驰驯驲驳驻驽驹驵驾骀驸驶驼驷骂骈骇驳骃骆骎骏骋骍骓骔骒骑骐验骛骗骗鬃骙骞骘骝腾驺骚骟骡蓦骜骖骠骢驱骅骕骁骣骄验骡惊驿骤驴骧骥骦骊骉鲠髅脏体髌髋鬓发疬松胡须鬓斗斗闹哄阋斗阄郁魉魇鱼鱽鱾鲀鲁鲂鱿鲄鲅鲆鲌鲉鲧鲏鲇鲐鲍鲋鲊鲒鲘鲕鲖鲔鲛鲑鲜鲓鲪鳀鲝鲧鲠鲩鲤鲨鲬鲻鲯鲭鲞鲷鲴鲱鲵鲲鲳鲸鲮鲰鲶鲺鲹鳀鲫鳊鳈鲗鳂鲽鳇鳅鳅鲾鳄鳆鳃鳁鳒鳑鳋鲥鳏鳎鳐鳍鳁鲢鳌鳓鳘鲦鲣鲹鳗鳛鳔鳉鳙鳕鳖鳟鳝鳝鳜鳞鲟鲼鲎鲙鳣鳡鳢鲿鲚鳠鳄鲈鲡鸟凫鸠鸤凤鸣鸢鸩鸨鸦鸰鸵鸳鸲鸮鸱鸪鸯鸭鸴鸸鸹鸻鸿鸽鸺鸼鹀鹃鹆鹁鹈鹅鹅鹄鹉鹌鹏鹐鹎鹊鸦鹓鹍鸫鹑鹒鹋鹙鹕鹗鹖鹍鹛鹜鸧莺鹟鹤鹠鹡鹘鹣鹚鹚鹢鹞鸡鹝鹧鹥鸥鸷鹨鸶鹪鹔鹩燕鹫鹇鹇鹬鹰鹭鹇鹯鹱莺鹲鸬鹴鹦鹳鹂鸾卤咸鹾碱盐狍丽麦麸面曲曲面么么黄黉点党黪霉黡黩黾鼋鼌鳌鳖鼍冬鼹齄齐斋赍齑齿龀龁龂龅龇龃龆龄出龈啮龊龉龋腭龌龙庞龚龛龟"]
    _ccMapsCache = null
    _cc(txt, mode) {
        if (!txt || !mode || mode === "none") return txt;
        if (!this._ccMapsCache) {
            const build = (src, dst) => {
                const m = Object.create(null);
                for (let i = 0; i < src.length; i++) m[src[i]] = dst[i];
                return m;
            };
            this._ccMapsCache = {
                t: build(this._ccData[0], this._ccData[1]),
                s: build(this._ccData[2], this._ccData[3]),
            };
        }
        const map = this._ccMapsCache[mode];
        if (!map) return txt;
        let out = "";
        for (const ch of String(txt)) out += map[ch] || ch;
        return out;
    }
}
