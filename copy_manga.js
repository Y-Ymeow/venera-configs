/** @type {import('./_venera_.js')} */
class CopyManga extends ComicSource {
    name = "拷贝漫画"
    key = "copy_manga"
    version = "2.0.1"
    minAppVersion = "1.6.0"
    url = "https://cdn.jsdelivr.net/gh/Y-Ymeow/venera-configs@main/copy_manga.js"

    static COPY_HEADER = {
        origin: "https://2025copy.com",
        version: "2026.08.21",
        webp: "0",
        loginSource: "freeSite",
        loginVersion: "2025.05.09",
    }

    static HOT_HEADER = {
        origin: "https://m.relamanhua.org",
        version: "2025.11.21",
        webp: "1",
        loginSource: "Offical",
        loginVersion: "2025.02.12",
    }

    static API_DOMAINS = [
        { value: "api.copy4000.com", text: "api.copy4000.com（大陆专线 拷贝新站2）", hot: false },
        { value: "api.mangacopy.com", text: "api.mangacopy.com（国际服）", hot: false },
        { value: "mapi.copy20.com", text: "mapi.copy20.com（大陆专线1）", hot: false },
        { value: "mapi.copy2000.site", text: "mapi.copy2000.site（大陆专线2）", hot: false },
        { value: "api.2026copy.com", text: "api.2026copy.com（大陆专线3）", hot: false },
        { value: "api.copy3000.com", text: "api.copy3000.com（拷贝新站）", hot: false },
        { value: "api.copy5000.com", text: "api.copy5000.com（拷贝新站3）", hot: false },
        { value: "mapi.hotmangasd.com", text: "mapi.hotmangasd.com（热辣漫画）", hot: true },
        { value: "api.manga2025.com", text: "api.manga2025.com（热辣线路2）", hot: true },
        { value: "mapi.hotmangasf.com", text: "mapi.hotmangasf.com（热辣线路3）", hot: true },
        { value: "mapi.hotmangasg.com", text: "mapi.hotmangasg.com（热辣线路4）", hot: true },
        { value: "mapi.elfgjfghkk.club", text: "mapi.elfgjfghkk.club（热辣线路5）", hot: true },
        { value: "mapi.fgjfghkk.club", text: "mapi.fgjfghkk.club（热辣线路6）", hot: true },
        { value: "mapi.fgjfghkkcenter.club", text: "mapi.fgjfghkkcenter.club（热辣线路7）", hot: true },
        { value: "custom", text: "自定义 API 域名", hot: false },
    ]

    static WEB_DOMAINS = [
        { value: "www.copy5000.com", text: "www.copy5000.com" },
        { value: "www.mangacopy.com", text: "www.mangacopy.com（国际服）" },
        { value: "www.copy20.com", text: "www.copy20.com" },
        { value: "www.2026copy.com", text: "www.2026copy.com" },
        { value: "www.copy3000.com", text: "www.copy3000.com" },
        { value: "www.copy4000.com", text: "www.copy4000.com" },
        { value: "www.manga2025.com", text: "www.manga2025.com（热辣桌面端）" },
        { value: "m.manga2025.com", text: "m.manga2025.com（热辣移动端）" },
        { value: "custom", text: "自定义 WebView 域名" },
    ]

    settings = {
        api_domain: {
            title: "API 域名",
            type: "select",
            options: CopyManga.API_DOMAINS.map((d) => ({ value: d.value, text: d.text })),
            default: "api.copy4000.com",
        },
        custom_api_domain: {
            title: "自定义 API 域名（API 域名选择“自定义”时生效）",
            type: "input",
            default: "",
        },
        webview_domain: {
            title: "WebView / 链接域名",
            type: "select",
            options: CopyManga.WEB_DOMAINS.map((d) => ({ value: d.value, text: d.text })),
            default: "www.copy5000.com",
        },
        custom_webview_domain: {
            title: "自定义 WebView 域名",
            type: "input",
            default: "",
        },
        latest_update: {
            title: "最新页显示",
            type: "select",
            options: [
                { value: "latest_update", text: "近期更新" },
                { value: "new_books", text: "最新上架" },
            ],
            default: "latest_update",
        },
        cc: {
            title: "简繁转换",
            type: "select",
            options: [
                { value: "none", text: "默认（不转换）" },
                { value: "s", text: "简体" },
                { value: "t", text: "繁體" },
            ],
            default: "none",
        },
        resolution: {
            title: "图片分辨率",
            type: "select",
            options: [
                { value: "800", text: "800p" },
                { value: "1200", text: "1200p" },
                { value: "1500", text: "1500p（原图）" },
            ],
            default: "1500",
        },
        platform: {
            title: "平台参数（部分报错时可切换）",
            type: "select",
            options: [
                { value: "none", text: "无" },
                { value: "blank", text: "空格" },
                { value: "1", text: "1" },
                { value: "2", text: "2" },
                { value: "3", text: "3" },
                { value: "4", text: "4" },
                { value: "5", text: "5" },
            ],
            default: "1",
        },
        ua: {
            title: "User-Agent",
            type: "input",
            default: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/114.0",
        },
        hide_continuous: {
            title: "隐藏默认连载章节（作品名，一行一个）",
            type: "input",
            default: "",
        },
        show_comments: {
            title: "显示漫画总评",
            type: "switch",
            default: true,
        },
        comment_block_regex: {
            title: "吐槽正则屏蔽（一行一个正则，匹配正文任意部分即屏蔽）",
            type: "input",
            default: "",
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

    get apiDomain() {
        const selected = this._setting("api_domain", "api.copy4000.com");
        if (selected !== "custom") return selected;
        const custom = String(this._setting("custom_api_domain", "")).trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
        return custom || "api.copy4000.com";
    }

    get apiOption() {
        const d = this.apiDomain;
        return CopyManga.API_DOMAINS.find((x) => x.value === d) || { value: d, hot: false };
    }

    get webBase() {
        const selected = this._setting("webview_domain", "www.copy5000.com");
        const host = selected === "custom"
            ? String(this._setting("custom_webview_domain", "")).trim().replace(/^https?:\/\//, "").replace(/\/+$/, "")
            : selected;
        return "https://" + (host || "www.copy5000.com");
    }

    get apiBase() {
        return `https://${this.apiDomain}/api/v3`;
    }

    get apiHeaders() {
        const hot = this.apiOption.hot;
        const preset = hot ? CopyManga.HOT_HEADER : CopyManga.COPY_HEADER;
        const platform = this._platformValue();
        const headers = {
            "Accept": "application/json",
            "Accept-Language": "en-US,en;q=0.9,zh-TW;q=0.8,zh;q=0.7",
            "Origin": preset.origin,
            "Version": preset.version,
            "Region": "0",
            "Webp": preset.webp,
            "User-Agent": this._setting("ua", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/114.0"),
            "sec-fetch-dest": "document",
            "sec-fetch-mode": "navigate",
            "sec-fetch-site": "same-origin",
            "sec-fetch-user": "?1",
            "upgrade-insecure-requests": "1",
        };
        if (platform !== null) headers["platform"] = platform;
        const authToken = this._token()
        if (authToken) headers["Authorization"] = "Token " + authToken;
        return headers;
    }

    _platformValue() {
        const v = this._setting("platform", "1");
        if (v === "none") return null;
        if (v === "blank") return " ";
        return String(v);
    }

    _tokenKey() {
        if (this.apiOption.hot) return "token_hot";
        return "token_copy";
    }

    _token() {
        try {
            return this.loadData(this._tokenKey()) || "";
        } catch (e) {
            return "";
        }
    }

    _ccMode() {
        return this._setting("cc", "none");
    }

    _resolution() {
        return String(this._setting("resolution", "1500"));
    }

    _imageUrl(url, resolution) {
        if (!url) return "";
        return String(url).replace(/\d+(?=x\.(?:jpg|webp)$)/i, resolution || this._resolution());
    }

    _blockedRegexes() {
        const raw = String(this._setting("comment_block_regex", ""));
        return raw.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    }

    _isBlockedComment(text) {
        for (const rule of this._blockedRegexes()) {
            try {
                if (new RegExp(rule).test(text)) return true;
            } catch (e) {}
        }
        return false;
    }

    _checkResponse(res) {
        if (!res) throw "网络请求失败";
        if (res.status === 210) {
            let msg = "";
            try {
                msg = JSON.parse(res.body).message || "";
            } catch (e) {}
            if (msg.includes("APP")) msg = "触发漫画防盗版机制，请尝试切换 VPN / 节点 / API 域名";
            else if (msg.includes("合法的整数值") || msg.includes("有效的整數值")) msg += "（请尝试切换平台参数）";
            throw `HTTP 210：${msg || "请求被拒绝"}`;
        }
        if (res.status === 401) throw "Login expired";
        if (res.status === 404) throw "HTTP 404：请尝试切换 API 域名";
        if (res.status === 503) throw "HTTP 503：网站暂时不可用，请稍后重试";
        if (res.status !== 200) throw `HTTP ${res.status}`;
        let json;
        try {
            json = JSON.parse(res.body);
        } catch (e) {
            if (/<!DOCTYPE html>/i.test(res.body || "")) throw "请求被跳转到 404 页面，请重新整理或切换 API 域名";
            throw "响应解析失败，请尝试切换 API 域名或平台参数";
        }
        if (json.code !== undefined && json.code !== 200) {
            throw `${json.code}：${json.message || "接口返回错误"}`;
        }
        return json.results !== undefined ? json.results : json;
    }

    async _get(url) {
        return this._checkResponse(await Network.get(url, this.apiHeaders));
    }

    async _postText(url, headers, body) {
        const fres = await fetch(url, { method: "POST", headers: headers, body: body });
        return { status: fres.status, headers: fres.headers || {}, body: await fres.text() };
    }

    async _postForm(url, body) {
        const headers = { ...this.apiHeaders, "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" };
        return this._checkResponse(await this._postText(url, headers, body));
    }

    _toComic(c, mode, resolution) {
        if (!c) return null;
        const theme = Array.isArray(c.theme) ? c.theme.map((t) => this._cc(t.name || "", mode)).filter(Boolean) : [];
        const authors = Array.isArray(c.author) ? c.author.map((a) => this._cc(a.name || "", mode)).filter(Boolean).join(", ") : "";
        return new Comic({
            id: c.path_word || "",
            title: this._cc(c.name || "", mode),
            subTitle: authors,
            cover: resolution ? this._imageUrl(c.cover, resolution) : (c.cover || ""),
            tags: theme,
            description: "",
        });
    }

    _maxPage(total, offset, limit, page) {
        const n = parseInt(total) || 0;
        if (n <= 0) return page;
        return Math.max(page, Math.ceil(n / limit));
    }

    account = {
        login: async (account, pwd) => {
            const salt = String(randomInt(1000, 9999));
            const preset = this.apiOption.hot ? CopyManga.HOT_HEADER : CopyManga.COPY_HEADER;
            let b64 = Convert.encodeBase64(Convert.encodeUtf8(pwd + "-" + salt));
            if (typeof b64 !== "string") b64 = Convert.decodeUtf8(b64);
            const body = "username=" + encodeURIComponent(account)
                + "&password=" + encodeURIComponent(String(b64))
                + "&salt=" + encodeURIComponent(salt)
                + "&source=" + encodeURIComponent(preset.loginSource)
                + "&version=" + encodeURIComponent(preset.loginVersion)
                + "&platform=" + encodeURIComponent(String(this._platformValue() || "1"));
            const res = await this._postText(
                `${this.apiBase}/login`,
                {
                    ...this.apiHeaders,
                    "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
                },
                body
            );
            const result = this._checkResponse(res);
            if (!result || !result.token) throw "登录失败";
            this.saveData(this._tokenKey(), result.token);
            return "ok";
        },
        logout: () => {
            this.deleteData("token_copy");
            this.deleteData("token_hot");
        },
        registerWebsite: null,
    }

    explore = [
        {
            title: "推荐",
            type: "multiPageComicList",
            load: async (page) => {
                const p = page || 1;
                const offset = (p - 1) * 21;
                const data = await this._get(`${this.apiBase}/recs?pos=3200102&limit=21&offset=${offset}`);
                const mode = this._ccMode();
                const res = this._resolution();
                return {
                    comics: (data.list || []).map((x) => this._toComic(x.comic, mode, res)).filter(Boolean),
                    maxPage: this._maxPage(data.total, offset, 21, p),
                };
            },
        },
        {
            title: "最新更新",
            type: "multiPageComicList",
            load: async (page) => {
                const p = page || 1;
                const offset = (p - 1) * 21;
                const mode = this._ccMode();
                if (this._setting("latest_update", "latest_update") === "new_books") {
                    const data = await this._get(`${this.apiBase}/update/newest?limit=21&offset=${offset}`);
                    const res = this._resolution();
                    const comics = (data.list || []).map((item) => {
                        const c = item.comic || item;
                        return this._toComic(c, mode, res);
                    }).filter(Boolean);
                    return { comics, maxPage: this._maxPage(data.total, offset, 21, p) };
                }
                const data = await this._get(`${this.apiBase}/comics?limit=21&offset=${offset}&ordering=-datetime_updated&_update=true`);
                return {
                    comics: (data.list || []).map((c) => this._toComic(c, mode, "")).filter(Boolean),
                    maxPage: this._maxPage(data.total, offset, 21, p),
                };
            },
        },
    ]

    category = {
        title: "拷贝漫画",
        parts: [
            {
                name: "主题",
                type: "dynamic",
                loader: async () => {
                    let themes = [];
                    try {
                        const data = await this._get(`${this.apiBase}/theme/comic/count?limit=100`);
                        themes = data.list || [];
                    } catch (e) {
                        try {
                            const cached = this.loadData("themes");
                            if (Array.isArray(cached)) themes = cached;
                        } catch (_) {}
                    }
                    if (themes.length) {
                        try { this.saveData("themes", themes); } catch (e) {}
                    }
                    const items = [{
                        label: "全部",
                        target: { page: "category", attributes: { category: "主题", param: "" } },
                    }];
                    for (const t of themes) {
                        items.push({
                            label: `${this._cc(t.name || "", this._ccMode())} (${t.count || 0})`,
                            target: { page: "category", attributes: { category: "主题", param: t.path_word || "" } },
                        });
                    }
                    return items;
                },
            },
            {
                name: "排行榜",
                type: "fixed",
                itemType: "category",
                categories: ["排行榜"],
                categoryParams: ["rank"],
            },
        ],
        enableRankingPage: false,
    }

    categoryComics = {
        load: async (category, param, options, page) => {
            const mode = this._ccMode();
            const p = page || 1;
            const offset = (p - 1) * 21;
            if (category === "排行榜" || param === "rank") {
                const audience = (options && options[0]) || "male";
                const rank = (options && options[1]) || "day";
                const data = await this._get(
                    `${this.apiBase}/ranks?type=1&limit=21&offset=${offset}&date_type=${encodeURIComponent(rank)}&audience_type=${encodeURIComponent(audience)}&_update=true`
                );
                return {
                    comics: (data.list || []).map((x) => this._toComic(x.comic, mode, "")).filter(Boolean),
                    maxPage: this._maxPage(data.total, offset, 21, p),
                };
            }
            const opts = options || [];
            let orderingRaw = "*datetime_updated";
            let region = "";
            let freeType = "";
            if (opts.length >= 5) {
                orderingRaw = opts[2] || orderingRaw;
                region = opts[3] || "";
                freeType = opts[4] || "";
            } else {
                orderingRaw = opts[0] || orderingRaw;
                region = opts[1] || "";
                freeType = opts[2] || "";
            }
            const ordering = String(orderingRaw).replace(/^\*/, "-");
            const theme = category === "主题" ? (param || "") : "";
            const qs = [
                `limit=21`,
                `offset=${offset}`,
                `ordering=${encodeURIComponent(ordering)}`,
                `_update=true`,
            ];
            if (region) qs.push(`top=${encodeURIComponent(region)}`);
            if (theme) qs.push(`theme=${encodeURIComponent(theme)}`);
            if (freeType) qs.push(`free_type=${encodeURIComponent(freeType)}`);
            const data = await this._get(`${this.apiBase}/comics?${qs.join("&")}`);
            return {
                comics: (data.list || []).map((c) => this._toComic(c, mode, "")).filter(Boolean),
                maxPage: this._maxPage(data.total, offset, 21, p),
            };
        },
        optionList: [
            {
                label: "受众（仅排行）",
                options: ["male-男频", "female-女频"],
                showWhen: ["排行榜"],
            },
            {
                label: "榜单（仅排行）",
                options: ["day-日榜（上升最快）", "week-周榜（最近7天）", "month-月榜（最近30天）", "total-总榜单"],
                showWhen: ["排行榜"],
            },
            {
                label: "排序",
                options: [
                    "*datetime_updated-更新时间（新→旧）",
                    "datetime_updated-更新时间（旧→新）",
                    "*popular-热度（高→低）",
                    "popular-热度（低→高）",
                ],
                notShowWhen: ["排行榜"],
            },
            {
                label: "地区/状态",
                options: ["-全部", "japan-日本", "korea-韩国", "west-欧美", "finish-已完结"],
                notShowWhen: ["排行榜"],
            },
            {
                label: "免费/付费",
                options: ["-全部", "1-免费", "2-付费"],
                notShowWhen: ["排行榜"],
            },
        ],
    }

    search = {
        load: async (keyword, options, page) => {
            const p = page || 1;
            const offset = (p - 1) * 21;
            const mode = this._ccMode();
            const q = String(keyword || "").trim();
            if (!q) {
                const data = await this._get(`${this.apiBase}/comics?limit=21&offset=${offset}&ordering=-datetime_updated&_update=true`);
                return {
                    comics: (data.list || []).map((c) => this._toComic(c, mode, "")).filter(Boolean),
                    maxPage: this._maxPage(data.total, offset, 21, p),
                };
            }
            const qType = (options && options[0]) || "";
            const data = await this._get(
                `${this.apiBase}/search/comic?limit=21&offset=${offset}&q=${encodeURIComponent(q)}&q_type=${encodeURIComponent(qType)}&_update=true`
            );
            const comics = (data.list || []).map((c) => this._toComic(c, mode, "")).filter(Boolean);
            if (!comics.length) throw "没有找到相关漫画";
            return { comics, maxPage: this._maxPage(data.total, offset, 21, p) };
        },
        optionList: [
            {
                type: "select",
                label: "搜索类型",
                options: ["-全部", "name-名称", "author-作者", "local-汉化组"],
            },
        ],
    }

    favorites = {
        multiFolder: false,
        addOrDelFavorite: async (comicId, folderId, isAdding) => {
            if (!this._token()) throw "Login expired";
            const detail = await this._get(`${this.apiBase}/comic2/${comicId}`);
            const uuid = detail && detail.comic ? detail.comic.uuid : "";
            if (!uuid) throw "获取漫画信息失败";
            const body = `comic_id=${encodeURIComponent(uuid)}&is_collect=${isAdding ? 1 : 0}`;
            await this._postForm(`${this.apiBase}/member/collect/comic`, body);
            return "ok";
        },
        loadComics: async (page, folder) => {
            const p = page || 1;
            const offset = (p - 1) * 21;
            const data = await this._get(
                `${this.apiBase}/member/collect/comics?limit=21&offset=${offset}&ordering=-datetime_modifier&_update=true`
            );
            const mode = this._ccMode();
            const comics = (data.list || []).map((x) => this._toComic(x.comic || x, mode, "")).filter(Boolean);
            if (data.total === 0 && page === 1) throw "书柜为空或未登录拷贝/热辣账号";
            return { comics, maxPage: this._maxPage(data.total, offset, 21, p) };
        },
    }

    comic = {
        loadInfo: async (id) => {
            const mode = this._ccMode();
            const res = this._resolution();
            const detail = await this._get(`${this.apiBase}/comic2/${id}`);
            const comic = detail.comic || {};
            const groups = detail.groups || {};
            const hidden = new Set(
                String(this._setting("hide_continuous", ""))
                    .split(/\r?\n/)
                    .map((x) => x.trim())
                    .filter(Boolean)
            );
            const chapters = new Map();
            for (const gk of Object.keys(groups)) {
                const g = groups[gk] || {};
                const groupPath = g.path_word || gk;
                let items = [];
                let offset = 0;
                let total = 0;
                while (true) {
                    const batch = await this._get(
                        `${this.apiBase}/comic/${id}/group/${encodeURIComponent(groupPath)}/chapters?limit=100&offset=${offset}&_update=true`
                    );
                    const list = batch.list || [];
                    total = batch.total || 0;
                    if (!list.length && items.length < total) throw "章节分页数据不完整，请稍后重试";
                    items = items.concat(list);
                    offset += 100;
                    if (items.length >= total || !list.length) break;
                }
                items.sort((a, b) => (a.index || 0) - (b.index || 0));
                const groupName = g.name || "";
                for (const ch of items) {
                    const prefix = groupName && ch.group_path_word !== "default" ? `${groupName}：` : "";
                    if (hidden.has(prefix + ch.name)) continue;
                    chapters.set(ch.uuid, this._cc(prefix + (ch.name || ""), mode));
                }
            }
            const authors = (comic.author || []).map((a) => this._cc(a.name || "", mode)).filter(Boolean);
            const themes = (comic.theme || []).map((t) => this._cc(t.name || "", mode)).filter(Boolean);
            const statusName = comic.status && comic.status.display ? this._cc(comic.status.display, mode) : "";
            const regionName = comic.region && comic.region.display ? this._cc(comic.region.display, mode) : "";
            const tags = { "作者": authors };
            if (statusName) tags["状态"] = [statusName];
            if (themes.length) tags["标签"] = themes;
            if (regionName) tags["地区"] = [regionName];
            if (comic.datetime_updated) tags["更新"] = [comic.datetime_updated];
            return new ComicDetails({
                title: this._cc(comic.name || "", mode),
                cover: this._imageUrl(comic.cover, res),
                description: this._cc(comic.brief || "", mode),
                tags,
                chapters,
                subId: comic.uuid || "",
                recommend: [],
                updateTime: comic.datetime_updated || "",
            });
        },

        loadEp: async (comicId, epId) => {
            const res = this._resolution();
            const pathWord = comicId;
            const preferred = this.apiOption.hot
                ? `${this.apiBase}/comic/${pathWord}/chapter/${epId}`
                : `${this.apiBase}/comic/${pathWord}/chapter2/${epId}`;
            let data;
            try {
                data = await this._get(preferred);
            } catch (e) {
                const alternative = this.apiOption.hot
                    ? `${this.apiBase}/comic/${pathWord}/chapter2/${epId}`
                    : `${this.apiBase}/comic/${pathWord}/chapter/${epId}`;
                try {
                    data = await this._get(alternative);
                } catch (e2) {
                    throw e;
                }
            }
            const chapter = data.chapter || {};
            const contents = chapter.contents || [];
            const words = chapter.words;
            let ordered = contents;
            if (Array.isArray(words) && words.length) {
                ordered = contents
                    .map((c, i) => ({ c, w: words[i] }))
                    .sort((a, b) => (a.w || 0) - (b.w || 0))
                    .map((x) => x.c);
            }
            const images = ordered.map((c) => this._imageUrl(c.url, res)).filter(Boolean);
            if (!images.length) throw "章节内容获取失败，该章节可能已被隐藏或删除";
            return { images };
        },

        onImageLoad: (url) => ({
            headers: {
                "Referer": "https://www.copy5000.com/",
                "User-Agent": this._setting("ua", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/114.0"),
            },
        }),

        onThumbnailLoad: (url) => ({
            headers: {
                "Referer": "https://www.copy5000.com/",
            },
        }),

        loadComments: async (comicId, subId, page, replyTo) => {
            if (!this._setting("show_comments", true)) return { comments: [], maxPage: 1 };
            if (!subId) return { comments: [], maxPage: 1 };
            const p = page || 1;
            const offset = (p - 1) * 20;
            let url = `${this.apiBase}/comments?comic_id=${encodeURIComponent(subId)}&limit=20&offset=${offset}`;
            if (replyTo) url += `&reply_id=${encodeURIComponent(replyTo)}&_update=true`;
            const data = await this._get(url);
            const comments = (data.list || [])
                .filter((e) => !this._isBlockedComment(e.comment || ""))
                .map((e) => new Comment({
                    userName: replyTo ? `${e.user_name} 👉 ${e.parent_user_name || ""}` : (e.user_name || ""),
                    avatar: e.user_avatar || "",
                    content: e.comment || "",
                    time: e.create_at || "",
                    replyCount: e.count || 0,
                    id: String(e.id || ""),
                }));
            const total = parseInt(data.total) || 0;
            return { comments, maxPage: this._maxPage(total, offset, 20, p) };
        },

        onClickTag: (namespace, tag) => ({ page: "search", keyword: tag }),

        link: {
            domains: [
                "www.mangacopy.com",
                "www.copy20.com",
                "www.2026copy.com",
                "www.copy3000.com",
                "www.copy4000.com",
                "www.copy5000.com",
                "www.manga2025.com",
                "m.manga2025.com",
            ],
            linkToId: (url) => {
                const m = String(url).match(/\/comic2?\/([A-Za-z0-9_-]+)/);
                return m ? m[1] : null;
            },
        },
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
