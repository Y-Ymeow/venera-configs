/** @type {import('./_venera_.js')} */

/**
 * 栗子漫画 (lizimh) 源 v1.2.7（基于 Walter498 原源及 2.33.30 修复版）
 * API requests use the official path + Unix timestamp signature.
 * Public metadata endpoints do not need an account token. Chapter v3 uses
 * the user's official session and remains subject to server account restrictions.
 */

class Lizimh extends ComicSource {
    constructor() { super(); this.installRepair(); }
    name = "栗子漫画";
    key = "lizimh";
    version = "1.2.7";
    minAppVersion = "1.2.2";
    url = "https://raw.githubusercontent.com/handahao666-boop/venera_comic_source/main/lizimh.js";

    // v2.32.0：回到最保守的寫法（App 的 QuickJS 引擎對 class 靜態 getter /
    // 複雜靜態欄位支援不佳，會導致整個源 init 失敗）。
    // 原应用公开 TXT 配置当前只下发此 HTTPS 入口。保留旧字段，候选去重。
    static accountOrigin = "https://mh.lizimh.net";
    static api = Lizimh.accountOrigin;
    static apiFallback = Lizimh.accountOrigin;
    static _useFallback = false;
    static _discoveryFlight = null;
    static _discoveryRetryAt = 0;

    // Application protocol constant, NOT a user's login credential.
    static signPrefix = "q2sIObYXCp2uBZgCNBlY93J3z67hK0wS";

    static apiHeaders(extra) {
        return Object.assign({
            "Accept": "application/json",
            "User-Agent": "Dart/3.5 (dart:io)",
        }, extra || {});
    }

    _loginPending = false;
    _loginEpoch = 0;

    account = {
        login: (email, password) => this.loginOfficialAccount(email, password),
        logout: () => this.logoutOfficialAccount(),
    };

    normalizeOfficialToken(value) {
        return typeof value === "string" ? value.trim().replace(/^jwt:\s*/i, "").replace(/^Bearer\s+/i, "").trim() : "";
    }

    officialToken() {
        return this.normalizeOfficialToken(this.loadData("officialSession_v1")?.token) ||
            this.normalizeOfficialToken(this.loadSetting("authToken"));
    }

    updateOfficialCredential(token) {
        if (this._officialCredential === token) return;
        for (const id of new Set([...Object.keys(this._officialCache), ...Object.keys(this._officialFlights)])) {
            this._officialEpoch[id] = (this._officialEpoch[id] || 0) + 1;
        }
        this._officialCache = {};
        this._officialAt = {};
        this._officialFlights = {};
        this._officialFailure = {};
        this._officialCredential = token;
    }

    async loginOfficialAccount(email, password) {
        email = String(email || "").trim();
        const pwd = String(password || "").trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !pwd) {
            throw new Error("请输入栗子漫画账号的邮箱和密码");
        }
        if (this._loginPending) throw new Error("正在登录，请稍候");

        const epoch = this._loginEpoch;
        this._loginPending = true;
        try {
            const url = Lizimh.accountOrigin + Lizimh.signedPath("/app/api/user/login");
            // Venera's dart:io transport omits request and response bodies from its logs.
            const headers = Lizimh.apiHeaders({"Content-Type": "application/json", "http_client": "dart:io", "cache-time": "no"});
            let response;
            try {
                response = await this.diagnosticTimeout(Network.sendRequest("POST", url, headers,
                    JSON.stringify({email, pwd}), {maskDataInLog: true}), 15000);
            } catch (_) {
                throw new Error("栗子登录接口连接失败，请检查网络后重试");
            }
            if (epoch !== this._loginEpoch) throw new Error("登录状态已变化，请重新登录");
            let payload;
            try { payload = JSON.parse(response.body); } catch (_) {}
            const status = Number(response?.status) || 0, code = Number(payload?.code);
            if (status === 429 || code === 429) throw new Error("登录请求过于频繁，请稍后重试");
            if (status >= 500) throw new Error("栗子登录服务暂不可用（HTTP " + status + "）");
            if (status < 200 || status >= 300 || ![200, 201].includes(code)) {
                throw new Error("登录失败，请确认邮箱、密码和账号状态");
            }
            const token = this.normalizeOfficialToken(payload?.data?.token);
            if (!/^\S+$/.test(token)) throw new Error("登录接口未返回有效凭证");
            this.saveData("officialSession_v1", {token});
            this.updateOfficialCredential(token);
            return true;
        } finally {
            this._loginPending = false;
        }
    }

    logoutOfficialAccount() {
        this._loginEpoch++;
        const settings = this.loadData("settings");
        if (settings && Object.prototype.hasOwnProperty.call(settings, "authToken")) {
            const next = Object.assign({}, settings);
            delete next.authToken;
            this.saveData("settings", next);
        }
        this.deleteData("officialSession_v1");
        this.updateOfficialCredential("");
    }

    static signedPath(target, timestamp) {
        const parts = String(target).split("?");
        const path = parts[0];
        const query = (parts.slice(1).join("?") || "").split("&").filter((entry) => {
            if (!entry) return false;
            const key = entry.split("=")[0];
            return key !== "lzsign" && key !== "t";
        });
        const addDefault = (key, value) => {
            if (!query.some((entry) => entry.split("=")[0] === key)) {
                query.push(key + "=" + encodeURIComponent(value));
            }
        };
        if (path === "/app/api/home/data" || path === "/app/api/configv2") {
            addDefault("packname", "com.jy.zyds");
            addDefault("appsign256", "");
        }
        if (path === "/app/api/configv2") addDefault("platform", "ios");
        const t = timestamp === undefined ? String(Math.floor(Date.now() / 1000)) : String(timestamp);
        if (!/^\d{10}$/.test(t)) throw new Error("Invalid API timestamp");
        const signature = Convert.hexEncode(Convert.md5(
            Convert.encodeUtf8(Lizimh.signPrefix + path + t))).toLowerCase();
        query.push("lzsign=" + signature, "t=" + t);
        return path + "?" + query.join("&");
    }


    // 圖片線路 (初始化時從 configv2 的 generators 覆蓋)
    // 每條線路: {name, url, proxy?, src?}  proxy=true 表示 url 是代理前綴, 真實圖床是 src
    static lines = [
        { name: "线路1 (CF优选海外)", url: "https://cdn.lzimg.xyz" },
        { name: "线路3 (i.lzimg)", url: "https://i.lzimg.xyz" },
        { name: "备用 (cf-1.imgio.club)", url: "https://cf-1.imgio.club" },
    ];
    static fallbackTags = ["热血","格斗","武侠","魔幻","魔法","冒险","爱情","搞笑","校园","科幻","后宫","励志","职场","美食","社会","黑道","战争","历史","悬疑","竞技","体育","恐怖","推理","生活","伪娘","治愈","神鬼","四格","百合","耽美","舞蹈","侦探","宅男","音乐","萌系","古风","恋爱","都市","穿越","游戏","其他","日常","腹黑","仙侠","修仙","纯爱","唯美","青春","彩虹","权谋","宅斗","装逼","浪漫","偶像","大女主","复仇","虐心","灵异","逆袭","妖怪","架空","动作","宫斗","脑洞","战斗","怪物","系统","智斗","机甲","高甜","异能","末日","奇幻","正能量","宫廷","亲情","剧情","轻小说","暗黑","长条","玄幻","霸总","其它","节操","欧风","女神","转生","异形","反套路","重生","性转"];
    static fallbackClasses = [["国漫",1],["日漫",2],["韩漫",3],["美漫",4],["精选推荐",5]];

    settings = {
        imageLine: {
            title: "图片线路 (auto=自动测速)",
            type: "select",
            options: [
                { value: "auto", text: "自动测速 (推荐)" },
                { value: "0", text: "线路1 (CF优选海外)" },
                { value: "1", text: "线路2 (mechat)" },
                { value: "2", text: "线路3 (i.lzimg)" },
                { value: "3", text: "备用 (cf-1.imgio.club)" },
            ],
            default: "auto",
        },
        speedTest: {
            title: "API 节点延迟（验证有效响应）",
            type: "callback", buttonText: "开始测速",
            callback: async () => this.runDiagnosticTest(false),
        },
        imageSpeedTest: {
            title: "图片下载测速（会消耗流量）",
            type: "callback", buttonText: "开始测速",
            callback: async () => this.runDiagnosticTest(true),
        },
        communityCheck: {
            title: "接口自檢（社區／首頁）",
            type: "callback",
            buttonText: "開始檢查",
            callback: async () => {
                const lines = [];
                const check = async (label, path) => {
                    try {
                        const data = await Lizimh.getJson(path);
                        const n = data && data.list ? data.list.length : "-";
                        lines.push(label + "：OK，項目數 " + n);
                    } catch (e) {
                        let msg = String(e);
                        const http = msg.match(/HTTP \d{3}/);
                        const code = msg.match(/API code \d+/);
                        lines.push(label + "：" + (http ? http[0] : code ? code[0] : "失敗"));
                    }
                };
                await check("健康檢查", "/app/api/health");
                await check("社區帖子", "/app/api/community/posts?page_size=10&sort_type=0");
                await check("首頁", "/app/api/home/data");
                const text = "栗子接口自檢：\n" + lines.join("\n");
                if (typeof UI.showDialog === "function") {
                    UI.showDialog("接口自檢", text, [
                        {text: "關閉", callback: () => {}},
                        {text: "重新檢查", callback: () => this.loadSetting("communityCheck")},
                    ]);
                } else {
                    UI.showMessage(text);
                }
            },
        },
        authToken: {
            title: "官方登录凭证 (JWT，选填)",
            type: "input",
            default: "",
            description: "也可在漫画源页面使用栗子漫画账号登录。此处兼容已持有的官方 JWT 凭证。",
        },
        maxPages: {
            title: "单章最大页数 (探测上限)",
            type: "select",
            options: [
                { value: "150", text: "150 页" },
                { value: "300", text: "300 页 (默认)" },
                { value: "600", text: "600 页" },
            ],
            default: "300",
        },
    };

    category = {
        title: "栗子漫画",
        parts: [
            { name: "推荐", type: "fixed", categories: ["热门排行"], categoryParams: ["rank"], itemType: "category" },
            { name: "题材", type: "fixed", categories: Lizimh.fallbackTags, categoryParams: Lizimh.fallbackTags.map((t) => "tag:" + t), itemType: "category" },
            { name: "地区", type: "fixed", categories: Lizimh.fallbackClasses.map((c) => c[0]), categoryParams: Lizimh.fallbackClasses.map((c) => "class:" + c[1]), itemType: "category" },
            { name: "状态", type: "fixed", categories: ["连载", "完结"], categoryParams: ["isend:0", "isend:1"], itemType: "category" },
        ],
    };

    explore = [
        {
            title: "栗子漫画",
            type: "multiPartPage",
            load: async (page) => {
                let parts = [];
                const errors = [];
                const recordError = (e) => {
                    const safe = String(e).replace(/https?:\/\/[^\s;()]+/g, "[API]");
                    if (errors.indexOf(safe) < 0) errors.push(safe);
                    return null;
                };
                // v2.24.0 提速：所有請求同時發射（Promise 並行），總耗時
                // ≈ 最慢的一個請求，而不是十幾個請求排隊相加。
                // home/data 只抓一次，推荐池與周期更新共用同一個 Promise。
                let homeP = Lizimh.getJson("/app/api/home/data").catch(recordError);
                let tagP = ["系统", "穿越", "玄幻"].map((tag) =>
                    Lizimh.getJson("/app/api/search/full?q=" + encodeURIComponent(tag) + "&page=1")
                        .then((res) => ({ tag: tag, res: res }))
                        .catch(recordError)
                );
                let rankP = Lizimh.getJson("/app/api/rank/list").catch(recordError);
                let catP = [];
                for (let p = 1; p <= 6; p++) {
                    catP.push(Lizimh.getJson("/app/api/category/list?page=" + p).catch(recordError));
                }

                // ① 首页推荐：精選國漫 + 系統/穿越/玄幻 三種題材，合成一個大池子。
                // 宿主首頁只顯示 6 本，「换一换」從整個池子裡抽 → 種類才夠多。
                try {
                    let pool = [];
                    let seen = {};
                    let add = (c) => {
                        let id = String(c.id || "");
                        if (!id || seen[id]) return;
                        seen[id] = 1;
                        pool.push(c);
                    };
                    let home = await homeP;
                    if (home) {
                        for (let g of home.home_content_list || []) {
                            let t = String(g.title || "");
                            if (t.indexOf("国漫") >= 0) {
                                for (let c of g.comic_list || []) add(c);
                            }
                        }
                    }
                    // 注意：search/full 是「全文搜尋」，不是標籤篩選 ——
                    // 搜「系统」會撈回一堆只是內文提到系統、標籤完全不是系統的作品，
                    // 所以這裡必須再用 tags 精確比對，否則推薦池會混進一堆無關標籤。
                    for (let r of await Promise.all(tagP)) {
                        if (!r) continue;
                        for (let c of r.res.search_full || []) {
                            let tags = String(c.tags || "").split(",").map((t) => t.trim());
                            let name = String(c.name || "");
                            // 標籤命中，或作品名直接帶該關鍵詞，才算這個題材
                            if (tags.indexOf(r.tag) >= 0 || name.indexOf(r.tag) >= 0) add(c);
                        }
                    }
                    if (pool.length) {
                        parts.push({
                            title: "首页推荐",
                            comics: pool.map((c) => this.parseComic(c, "desc")),
                        });
                    }
                } catch (e) {}
                // ② 周期更新：按 updatedAt 算出「星期几更新」，分到周一~周日
                try {
                    let pool = [];
                    let home = await homeP;      // 同一 Promise，不會重複發請求
                    if (home) {
                        for (let g of home.home_content_list || []) {
                            pool.push(...(g.comic_list || []));
                        }
                    }
                    let rank = await rankP;
                    if (rank) {
                        for (let g of rank.rank_list || []) {
                            pool.push(...(g.comic_list || []));
                        }
                    }
                    for (let data of await Promise.all(catP)) {
                        if (!data) continue;
                        pool.push(...(data.category_list || []));
                    }
                    let names = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
                    let buckets = [[], [], [], [], [], [], []];
                    let seen = {};
                    for (let c of pool) {
                        if (!c || !c.updatedAt) continue;
                        let id = String(c.id);
                        if (seen[id]) continue;
                        seen[id] = 1;
                        let w = new Date(Number(c.updatedAt) * 1000).getDay();
                        if (isNaN(w)) continue;
                        // v2.25.0：不再封頂 12 本 —— 池裡有多少給多少，
                        // App「查看更多」會全部列出
                        buckets[w].push(this.parseComic(c, "chapter"));
                    }
                    for (let i of [1, 2, 3, 4, 5, 6, 0]) {
                        if (buckets[i].length) {
                            parts.push({ title: names[i], comics: buckets[i] });
                        }
                    }
                } catch (e) {}
                if (!parts.length) throw new Error("探索页加载失败" + (errors.length ? ": " + errors.slice(0, 2).join("; ") : ""));
                return parts;
            },
        },
    ];


    // 圖片 URL -> 線路索引 / 原始路徑, 供失敗換線使用
    _imgLine = {};
    _imgPath = {};
    _lineOrder = null;   // 測速後的線路優先順序 (索引數組)

    _diagnosticBusy = false;

    async diagnosticTimeout(task, ms) {
        // The host supplies setTimeout without a timer ID or clearTimeout.
        // Ignore the eventual callback after resolution instead of cancelling it.
        return new Promise((resolve, reject) => {
            let settled = false;
            setTimeout(() => {
                if (settled) return;
                settled = true;
                reject(new Error("超时"));
            }, ms);
            Promise.resolve(task).then((value) => {
                if (settled) return;
                settled = true;
                resolve(value);
            }, (error) => {
                if (settled) return;
                settled = true;
                reject(error);
            });
        });
    }

    async diagnosticApi(base) {
        const start = Date.now();
        const r = await this.diagnosticTimeout(
            Network.get(base + Lizimh.signedPath("/app/api/v2/detail/57229"), Lizimh.apiHeaders()), 6000);
        if (r.status !== 200) throw new Error("HTTP " + r.status);
        const j = JSON.parse(r.body);
        if (j.code !== 201 || !j.data || !Array.isArray(j.data.chapters)) {
            throw new Error("非有效漫画接口响应");
        }
        return {ms: Date.now() - start, data: j.data};
    }

    async runDiagnosticTest(images) {
        if (this._diagnosticBusy) { UI.showMessage("测速仍在进行，请稍候"); return; }
        this._diagnosticBusy = true;
        let message;
        try {
            UI.showMessage(images ? "正在准备同一张样本图片，各线路并行下载…" : "正在并行验证 API 节点…");
            const bases = [Lizimh.api, Lizimh.apiFallback].filter((v,i,a) => a.indexOf(v) === i);
            const api = await Promise.all(bases.map(async base => {
                try { return {base, ok: true, ...await this.diagnosticApi(base)}; }
                catch (e) { return {base, ok: false, error: String(e)}; }
            }));
            api.sort((a,b) => Number(b.ok)-Number(a.ok) || (a.ms||0)-(b.ms||0));
            if (!images) {
                const shortError = (error) => {
                    const text = String(error || "");
                    if (/ENOTFOUND|DNS|lookup address/i.test(text)) return "DNS 不可用";
                    if (/timeout|超时/i.test(text)) return "连接超时";
                    const http = text.match(/HTTP \d{3}/);
                    return http ? http[0] : "连接失败";
                };
                message = api.map((r,i) => r.base + "\n" + (r.ok ? r.ms + "ms" + (i===0 ? " ★ 最快" : "") : shortError(r.error))).join("\n\n");
            } else {
                const available = api.find(r => r.ok);
                if (!available) throw new Error("API 均不可用，无法取得测试图片；未执行图片测速");
                const sample = available.data.chapters.find(c => typeof c.cover === "string" && /^\/(?!\/)/.test(c.cover));
                if (!sample) throw new Error("没有可用的相对路径图片样本");
                const results = await Promise.all(Lizimh.lines.map(async (line,i) => {
                    const start = Date.now();
                    try {
                        const n = await this.diagnosticTimeout((async () => {
                            const r = await fetch(this.lineAbs(sample.cover,i), {headers: {"User-Agent": "Mozilla/5.0", "Cache-Control": "no-cache"}});
                            if (r.status !== 200) throw new Error("HTTP " + r.status);
                            const bytes = new Uint8Array(await r.arrayBuffer());
                            const jpg = bytes[0]===255 && bytes[1]===216;
                            const png = bytes[0]===137 && bytes[1]===80 && bytes[2]===78 && bytes[3]===71;
                            const webp = bytes[0]===82 && bytes[1]===73 && bytes[8]===87 && bytes[9]===69;
                            if (bytes.length < 1024 || !(jpg || png || webp)) throw new Error("响应非有效测试图片");
                            return bytes.length;
                        })(), 8000);
                        const ms = Math.max(1,Date.now()-start);
                        return {i, name:line.name, ok:true, n, ms, rate:n*1000/ms};
                    } catch (e) { return {i,name:line.name,ok:false,error:String(e)}; }
                }));
                results.sort((a,b) => Number(b.ok)-Number(a.ok) || (b.rate||0)-(a.rate||0));
                message = results.map((r,k) => r.name + "\n" + (r.ok ? (r.rate/1024).toFixed(1) + " KB/s · " + r.ms + "ms · " + (r.n/1024).toFixed(1) + " KB" + (k===0 ? " ★ 最快" : "") : /timeout|超时/i.test(String(r.error)) ? "连接超时" : "连接失败")).join("\n\n");
                message += "\n\n同一张图片的有效下载速度，含连接耗时；受缓存及并行竞争影响，不代表带宽上限。超时仅停止等待，宿主请求可能仍在完成。";
            }
            message += "\n\n仅报告结果，不自动切换线路。";
        } catch (e) { message = "测速失败：" + String(e); }
        finally { this._diagnosticBusy = false; }
        const title = images ? "图片下载测速" : "API 节点延迟";
        if (typeof UI.showDialog === "function") {
            UI.showDialog(title, message, [
                {text: "关闭", callback: () => {}},
                {text: "重新测试", callback: () => this.runDiagnosticTest(images)},
            ]);
        } else { UI.showMessage(message); }
    }

    // 當前使用哪條線 (auto 時用測速結果第一條)
    currentLine() {
        let setting = "auto";
        try { setting = this.loadSetting("imageLine") || "auto"; } catch (e) {}
        if (setting !== "auto") {
            let i = parseInt(setting);
            if (!isNaN(i) && i >= 0 && i < Lizimh.lines.length) return i;
        }
        if (this._lineOrder && this._lineOrder.length) return this._lineOrder[0];
        return 0;
    }

    lineUrl(idx) {
        let i = (idx === undefined || idx === null) ? this.currentLine() : idx;
        if (i < 0 || i >= Lizimh.lines.length) i = 0;
        return Lizimh.lines[i].url;
    }

    // Official JWT lists contain generator markers. Keep their order but use
    // the configured plain-image CDN; the marker-specific host serves binary data.
    // Persist paths, not a selected CDN URL. Also repair pre-fix absolute caches.
    officialImagePath(value) {
        const text = String(value || "");
        const marker = text.match(/\$jp\$(?:cf)?/);
        if (marker) return text.slice(marker.index + marker[0].length);
        for (const line of Lizimh.lines) {
            if (line.proxy && line.src && text.startsWith(line.url)) {
                try {
                    const src = decodeURIComponent(text.slice(line.url.length));
                    if (src.startsWith(line.src + "/")) return src.slice(line.src.length);
                } catch (_) {}
            }
        }
        const m = text.match(/^https?:\/\/([^/]+)(\/.*)$/);
        if (m) {
            const host = m[1].toLowerCase();
            if (host === "pic.lizimh.net" || host === "img2.mechat.fun") return m[2];
            const known = ["cdn.lzimg.xyz", "i.lzimg.xyz", "cf-1.imgio.club", "media.imgo.buzz", "img.mechat.fun"];
            if (known.indexOf(host) >= 0 || Lizimh.lines.some(x => !x.proxy && text.startsWith(x.url + "/"))) return m[2];
        }
        return text;
    }

    officialImageUrls(values) {
        const line = this.currentLine();
        return values.map(value => {
            const path = this.officialImagePath(value);
            const url = this.abs(path);
            this._imgLine[url] = line;
            this._imgPath[url] = path;
            return url;
        });
    }

    // 由相對路徑構造絕對 URL (供探測與換線使用)
    lineAbs(path, idx) {
        path = this.officialImagePath(path);
        let i = (idx === undefined || idx === null) ? this.currentLine() : idx;
        if (i < 0 || i >= Lizimh.lines.length) i = 0;
        let line = Lizimh.lines[i];
        if (line.proxy && line.src) {
            return line.url + encodeURIComponent(line.src + path);
        }
        return line.url + path;
    }

    // 解析服務端下發的線路 JS (img_generator.code), 跳過加密線路
    static parseGenerators(code, generators) {
        let text = "";
        try {
            text = Convert.decodeUtf8(Convert.decodeBase64(code));
        } catch (e) {
            text = "";
        }
        let out = [];
        for (let gen of generators || []) {
            if (gen.encrypt === true) continue;      // 加密線路: 插件無法解碼, 直接跳過
            let fn = gen.func || "";
            let host = gen.url || "";
            let proxy = false, srcHost = "";
            if (fn && text) {
                let re = new RegExp("function\\s+" + fn + "\\s*\\([^)]*\\)\\s*\\{([\\s\\S]*?)\\n\\}");
                let m = text.match(re);
                if (m) {
                    let body = m[1];
                    if (body.indexOf("encodeURIComponent") >= 0) {
                        proxy = true;
                        let pm = body.match(/return\s+"([^"]+)"\s*\+\s*encodeURIComponent/);
                        if (pm) host = pm[1];
                        let sm = body.match(/var\s+t\s*=\s*"([^"]+)"/);
                        if (sm) srcHost = sm[1];
                    } else {
                        let dm = body.match(/return\s+"([^"]*)"\s*\+\s*u/);
                        if (dm && dm[1]) host = dm[1];
                    }
                }
            }
            if (!host || !/^https?:\/\//.test(host)) continue;
            host = host.replace(/\/$/, "");
            if (srcHost) srcHost = srcHost.replace(/\/$/, "");
            out.push({
                name: gen.name || fn || ("线路" + (out.length + 1)),
                url: host,
                proxy: proxy,
                src: srcHost,
            });
        }
        return out;
    }

    abs(path) {
        if (!path) return "";
        path = this.officialImagePath(path);
        if (path.startsWith("http")) return path;
        let line = Lizimh.lines[this.currentLine()] || Lizimh.lines[0];
        if (line.proxy && line.src) {
            return line.url + encodeURIComponent(line.src + path);
        }
        return line.url + path;
    }

    // 測速: 對每條線發一次 HEAD, 按延遲排序 (auto 模式使用)
    async speedTest() {
        // 只對直連線路測速（代理型線路單獨排到最後，避免探測繞代理而變慢）
        let direct = [], proxy = [];
        for (let i = 0; i < Lizimh.lines.length; i++) {
            (Lizimh.lines[i].proxy ? proxy : direct).push(i);
        }
        if (direct.length) {
            // v2.30.1：改成【並行】測速 + 短超時（原本逐條等 2.5 秒，
            // 有斷線線路時光是測速就要好幾秒 → 使用者感覺「載入慢成狗」）
            let measured = await Promise.all(direct.map(async (i) => {
                let t0 = Date.now();
                let ok = false;
                try {
                    let res = await Promise.race([
                        Network.sendRequest("HEAD", Lizimh.lines[i].url + "/", {}),
                        this.sleep(800).then(() => null),
                    ]);
                    ok = res && res.status && res.status < 500;
                } catch (e) { ok = false; }
                let dt = Date.now() - t0;
                return { i: i, ms: ok ? dt : 999999 };
            }));
            measured.sort((a, b) => a.ms - b.ms);
            this._lineMs = {};
            for (let m of measured) this._lineMs[m.i] = m.ms;
            this._lineOrder = measured.map((r) => r.i).concat(proxy);
            let best = Lizimh.lines[this._lineOrder[0]];
            console.log("[lizimh] 线路测速(仅直连): " + measured.map((r) =>
                Lizimh.lines[r.i].name + "=" + (r.ms > 900000 ? "超时" : r.ms + "ms")).join(", ")
                + " → 选用 " + best.name);
            return;
        }
        let results = [];
        for (let i = 0; i < Lizimh.lines.length; i++) {
            let t0 = Date.now();
            let ok = false;
            try {
                let res = await Promise.race([
                    Network.sendRequest("HEAD", Lizimh.lines[i].url + "/", {}),
                    this.sleep(2500).then(() => null),
                ]);
                ok = res && res.status && res.status < 500;
            } catch (e) { ok = false; }
            let dt = Date.now() - t0;
            results.push({ i: i, ms: ok ? dt : 999999 });
            await this.sleep(60);
        }
        results.sort((a, b) => a.ms - b.ms);
        this._lineOrder = results.map((r) => r.i);
        let best = Lizimh.lines[this._lineOrder[0]];
        console.log("[lizimh] 线路测速: " + results.map((r) =>
            Lizimh.lines[r.i].name + "=" + (r.ms > 900000 ? "超时" : r.ms + "ms")).join(", ")
            + " → 选用 " + best.name);
    }

    // 圖片加載失敗時, 換下一條線重試同一張圖
    nextLineUrl(url) {
        let path = this._imgPath[url];
        if (!path) {
            let m = String(url).match(/^https?:\/\/[^/]+(\/.*)$/);
            path = m ? m[1] : null;
        }
        if (!path) return null;
        let cur = this._imgLine[url];
        if (cur === undefined) cur = this.currentLine();
        let order = this._lineOrder || Lizimh.lines.map((_, i) => i);
        let pos = order.indexOf(cur);
        for (let k = 1; k <= order.length; k++) {
            let nxt = order[(pos + k) % order.length];
            if (nxt === cur) continue;
            let nu = this.lineAbs(path, nxt);
            this._imgLine[nu] = nxt;
            this._imgPath[nu] = path;
            return nu;
        }
        return null;
    }

    // mode: undefined -> 用作者當副標題; "desc" -> 用簡介; "chapter" -> 用「第N话」
    parseComic(c, mode) {
        let sub = c.author || "";
        if (mode === "desc") {
            let t = String(c.content || "").replace(/\s+/g, " ").trim();
            sub = t.length > 22 ? t.substring(0, 22) + "…" : t;
        } else if (mode === "chapter") {
            let n = Number(c.nums);
            sub = n > 0 ? "第" + n + "话" : (Number(c.isend) === 1 ? "已完结" : "连载中");
        }
        return new Comic({
            id: String(c.id),
            title: c.name || "",
            subTitle: sub,
            cover: this.abs(c.picY || c.picX || c.cover),
            tags: (c.tags || "").split(",").filter((t) => t),
            description: c.content || "",
        });
    }

    // The app calls this (via the JS bridge) to use the source's own request
    // path, which this host accepts where the app's client is rejected.
    // body == null  -> GET; otherwise POST with the user's token (writes need
    // the same authorization the official client sends).
    apiFetch = async (path, body) => {
        const hasBody = body !== undefined && body !== null && String(body) !== "";
        if (!hasBody) {
            // Must match the {code,data} envelope the app parses; getJson
            // already unwrapped it, so wrap it back.
            return JSON.stringify({ code: 201, data: await Lizimh.getJson(path) });
        }
        const token = this.officialToken();
        const bases = token ? [Lizimh.accountOrigin] : [...new Set([Lizimh.api, Lizimh.apiFallback])];
        let last = "請求失敗";
        for (const base of bases) {
            try {
                const headers = {
                    "Accept": "application/json",
                    "Content-Type": "application/json; charset=utf-8",
                    "User-Agent": "Dart/3.5 (dart:io)",
                };
                if (token) headers["authorization"] = token;
                // Without a bound a stalled POST leaves the app waiting forever
                // with no error, which looks like a dead button.
                // The host serialises objects itself; sending a raw string made
                // the server answer 400 "请求参数解析失败".
                let payload = body;
                try { payload = JSON.parse(String(body)); } catch (e) {}
                const send = (data, extraHeaders) => Promise.race([
                    Network.sendRequest(
                        "POST",
                        base + Lizimh.signedPath(path),
                        Object.assign({}, headers, extraHeaders || {}),
                        data,
                        {maskHeadersInLog: ["authorization", "Authorization"]},
                    ),
                    new Promise((resolve) => setTimeout(
                        () => resolve({ status: 0, body: "" }), 15000)),
                ]);
                let res = await send(payload);
                if (res && res.status === 400 && payload && typeof payload === "object") {
                    // The server may expect a form body; retry once that way.
                    const form = Object.keys(payload).map((k) =>
                        encodeURIComponent(k) + "=" +
                        encodeURIComponent(String(payload[k]))).join("&");
                    const retry = await send(form, {
                        "Content-Type": "application/x-www-form-urlencoded",
                    });
                    if (retry && retry.status === 200) res = retry;
                }
                if (!res || res.status !== 200) {
                    let detail = "";
                    try {
                        const parsed = JSON.parse(res && res.body ? res.body : "");
                        if (parsed && parsed.msg) detail = "：" + parsed.msg;
                    } catch (e) {}
                    last = res && res.status === 0
                        ? "請求超時"
                        : ("HTTP " + (res ? res.status : "?") + detail);
                    continue;
                }
                const parsed = JSON.parse(res.body);
                if (parsed.code !== 201 && parsed.code !== 200) {
                    throw new Error(parsed.msg || ("API code " + parsed.code));
                }
                Lizimh._useFallback = base === Lizimh.apiFallback;
                return JSON.stringify({ code: 201, data: parsed.data || {} });
            } catch (e) {
                last = String(e && e.message ? e.message : e);
            }
        }
        throw new Error(last);
    };

    static apiRequest(url, milliseconds = 8000) {
        // Bounds waiting only; Venera does not expose cancellation of this request.
        return new Promise((resolve, reject) => {
            let finished = false;
            const finish = (callback, value) => { if (!finished) { finished = true; callback(value); } };
            Promise.resolve(Network.get(url, Lizimh.apiHeaders({ "cache-time": "no", "Cache-Control": "no-cache" })))
                .then(value => finish(resolve, value), error => finish(reject, error));
            setTimeout(() => finish(reject, new Error("连接超时")), milliseconds);
        });
    }

    static decodeApiTxt(value) {
        const encoded = String(value || "").replace(/["'\s]/g, "");
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length > 4096) throw new Error("域名配置格式异常");
        const input = Convert.decodeBase64(encoded);
        if (!input.byteLength || input.byteLength % 16) throw new Error("域名配置长度异常");
        const bytes = new Uint8Array(Convert.decryptAesEcb(input, Convert.encodeUtf8("f8d992c74b29491d8a3e3fd5f07389d8")));
        const padding = bytes[bytes.length - 1];
        if (padding < 1 || padding > 16 || !bytes.slice(-padding).every(x => x === padding)) throw new Error("域名配置解码失败");
        const base = Convert.decodeUtf8(bytes.slice(0, -padding).buffer).trim().replace(/\/+$/, "");
        // Only a public HTTPS hostname, never a path, local address, or IP literal.
        if (!/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(base)) throw new Error("域名配置不是有效 HTTPS 地址");
        return base;
    }

    static async discoverApi() {
        if (Lizimh._discoveryFlight) return Lizimh._discoveryFlight;
        if (Date.now() < Lizimh._discoveryRetryAt) throw new Error("官方域名配置暂不可用，请稍后刷新");
        Lizimh._discoveryRetryAt = Date.now() + 30000;
        const pending = (async () => {
            const names = ["adnet.lizimh.com", "adnet.lizi.lat"];
            for (const name of names) {
                // Independent official TXT records, with two HTTPS DNS providers.
                const replies = await Promise.all(["https://dns.google/resolve", "https://dns.alidns.com/resolve"].map(async provider => {
                    try {
                        const response = await Lizimh.apiRequest(provider + "?name=" + name + "&type=TXT", 5000);
                        if (response.status !== 200) return [];
                        const dns = JSON.parse(response.body);
                        return dns.Status === 0 && Array.isArray(dns.Answer) ? dns.Answer : [];
                    } catch (_) { return []; }
                }));
                const checked = new Set();
                for (const answers of replies) for (const answer of answers) {
                    if (answer.type !== 16) continue;
                    try {
                        const base = Lizimh.decodeApiTxt(answer.data);
                        if (checked.has(base)) continue;
                        checked.add(base);
                        // Public validation only; never send a personal token to a candidate.
                        const response = await Lizimh.apiRequest(base + Lizimh.signedPath("/app/api/configv2"), 5000);
                        const json = JSON.parse(response.body);
                        if (response.status !== 200 || json.code !== 201 || !json.data || !json.data.cfg_general || !Array.isArray(json.data.cfg_comic_class)) continue;
                        Lizimh.api = base; Lizimh.apiFallback = base; Lizimh._useFallback = false;
                        return base;
                    } catch (_) {}
                }
            }
            throw new Error("官方域名配置未找到可用入口");
        })();
        Lizimh._discoveryFlight = pending;
        try { return await pending; } finally { if (Lizimh._discoveryFlight === pending) Lizimh._discoveryFlight = null; }
    }

    static async getJson(path, recovered = false) {
        const bases = Lizimh._useFallback
            ? [Lizimh.apiFallback, Lizimh.api]
            : [Lizimh.api, Lizimh.apiFallback];
        const failures = [];
        for (const base of bases.filter((v, i, a) => a.indexOf(v) === i)) {
            try {
                const res = await Lizimh.apiRequest(base + Lizimh.signedPath(path));
                if (!res || res.error) throw new Error(String(res && res.error || "网络响应无效"));
                if (res.status !== 200) throw new Error("HTTP " + res.status);
                const json = JSON.parse(res.body);
                if (json.code !== 201) {
                    // Business denials are not a reason to rotate domains or replay.
                    const error = new Error("栗子接口拒绝请求（code " + String(json.code) + "），请在原应用核对服务或账号状态。");
                    error.businessFailure = true;
                    throw error;
                }
                if (json.data == null) throw new Error("接口缺少数据");
                Lizimh._useFallback = base === Lizimh.apiFallback;
                return json.data;
            } catch (e) {
                if (e && e.businessFailure) throw e;
                const message = String(e);
                const http = message.match(/HTTP \d{3}/);
                if (http && /HTTP (401|403|429)/.test(http[0])) {
                    const denied = new Error("栗子接口 " + http[0] + "，请在原应用核对权限或稍后重试。");
                    denied.businessFailure = true;
                    throw denied;
                }
                failures.push(base + ": " + (http ? http[0] : /dns|ENOTFOUND|11001|主机|域名/i.test(message) ? "域名解析失败" : /超时|timeout/i.test(message) ? "连接超时" : "网络或响应格式错误"));
            }
        }
        if (!recovered) {
            try { await Lizimh.discoverApi(); return await Lizimh.getJson(path, true); }
            catch (e) { if (e && e.businessFailure) throw e; failures.push("官方域名恢复未成功"); }
        }
        throw new Error("栗子接口请求失败 " + String(path).split("?")[0] + " (" + failures.join("; ") + ")");
    }

    static fmtDate(iso) { return iso ? String(iso).substring(0, 10) : ""; }

    static statusByLastUpdate(iso) {
        if (!iso) return "未知";
        let days = (Date.now() - Date.parse(iso)) / 86400000;
        if (isNaN(days)) return "未知";
        if (days > 365) return "完结";
        if (days > 45) return "暂时完结";
        return "连载中";
    }

    async init() {
        this.loadPersistedPages();
        this.loadPersistedVerified();
        try {
            let data = await Lizimh.getJson("/app/api/configv2");
            let g = data.cfg_general || {};
            let tags = (g.category_tabs && g.category_tabs.length) ? g.category_tabs : Lizimh.fallbackTags;
            let cls = data.cfg_comic_class || [];
            let classes = cls.length ? cls.map((c) => [c.name, c.id]) : Lizimh.fallbackClasses;
            // 图片线路: 解析服务端下发的 JS, 跳过加密线路
            let ig = g.img_generator || {};
            let gens = ig.generators || [];
            let lines = Lizimh.parseGenerators(ig.code || "", gens);
            if (!lines.length) {
                // 退回: 只取非加密且非百度代理的直连线路
                for (let gen of gens) {
                    if (gen.encrypt === true) continue;
                    if (gen.url && /^https?:\/\//.test(gen.url) && !/baidu\.com/.test(gen.url)) {
                        lines.push({ name: gen.name || gen.func, url: gen.url.replace(/\/$/, "") });
                    }
                }
            }
            lines.push({ name: "备用 (cf-1.imgio.club)", url: "https://cf-1.imgio.club" });
            if (lines.length) Lizimh.lines = lines;
            // 依服務端線路重建設置項 (保留 auto)
            let opts = [{ value: "auto", text: "自动测速 (推荐)" }];
            for (let i = 0; i < Lizimh.lines.length; i++) {
                opts.push({ value: String(i), text: Lizimh.lines[i].name });
            }
            try {
                this.settings.imageLine.options = opts;
            } catch (e) {}
            // auto 模式: 測速選最快
            let mode = "auto";
            try { mode = this.loadSetting("imageLine") || "auto"; } catch (e) {}
            if (mode === "auto") {
                try { await this.speedTest(); } catch (e) {}
            }
            this.category = {
                title: "栗子漫画",
                parts: [
                    { name: "推荐", type: "fixed", categories: ["热门排行"], categoryParams: ["rank"], itemType: "category" },
                    { name: "题材", type: "fixed", categories: tags, categoryParams: tags.map((t) => "tag:" + t), itemType: "category" },
                    { name: "地区", type: "fixed", categories: classes.map((c) => c[0]), categoryParams: classes.map((c) => "class:" + c[1]), itemType: "category" },
                    { name: "状态", type: "fixed", categories: ["连载", "完结"], categoryParams: ["isend:0", "isend:1"], itemType: "category" },
                ],
            };
        } catch (e) {
            // 配置拉取失败用内置清单
        }
    }

    search = {
        load: async (keyword, options, page) => {
            let q = encodeURIComponent(keyword);
            let data = await Lizimh.getJson(`/app/api/search/full?q=${q}`);
            let list = data.search_full || [];
            return { comics: list.map((c) => this.parseComic(c)), maxPage: 1 };
        },
    };

    categoryComics = {
        load: async (category, param, options, page) => {
            let comics = [];
            let p = page || 1;
            if (param === "rank") {
                let data = await Lizimh.getJson("/app/api/rank/list");
                for (let g of data.rank_list || []) {
                    comics.push(...(g.comic_list || []).map((c) => this.parseComic(c)));
                }
            } else {
                // v2.25.0：支援組合篩選 "tag:格斗|class:3|isend:0" + 分頁，
                // 供 App 分類頁（篩選 chips + 即時網格）多條件查詢使用。
                let qsParts = [];
                for (let seg of String(param || "").split("|")) {
                    if (seg.startsWith("tag:")) qsParts.push("tag=" + encodeURIComponent(seg.substring(4)));
                    else if (seg.startsWith("class:")) qsParts.push("class=" + seg.substring(6));
                    else if (seg.startsWith("isend:")) qsParts.push("isend=" + seg.substring(6));
                }
                if (qsParts.length) {
                    let data = await Lizimh.getJson(`/app/api/category/list?${qsParts.join("&")}&page=${p}`);
                    comics = (data.category_list || []).map((c) => this.parseComic(c));
                } else {
                    // v2.25.1：「全部」（沒有任何篩選條件）= 未篩選的分類總列表
                    let data = await Lizimh.getJson(`/app/api/category/list?page=${p}`);
                    comics = (data.category_list || []).map((c) => this.parseComic(c));
                }
            }
            let seen = new Set();
            comics = comics.filter((c) => !seen.has(c.id) && seen.add(c.id));
            // 非空就允許繼續翻頁（抓回空頁即到底）
            return { comics: comics, maxPage: comics.length ? p + 1 : p };
        },
        // Structured filter adapter used by the app category page. The API
        // already supports repeated tag/class/isend parameters; keep the
        // source-native values and let the server apply all selected rows.
        loadWithFilters: async (request) => {
            const filters = Array.isArray(request && request.filters)
                ? request.filters : [];
            const options = Array.isArray(request && request.options)
                ? request.options : [];
            const page = Number(request && request.page) || 1;
            const params = filters
                .map((f) => String(f.param || ''))
                .filter((p) => p && p !== 'rank');
            return await this.categoryComics.load(
                filters.length ? String(filters[0].category || '分類') : '分類',
                params.join('|'), options, page);
        },
    };

    // v2.28.0：供 App「清除本漫畫快取」按鈕呼叫 ——
    // 清掉這部漫畫的頁數快取/已驗證頁清單/封面快取，並持久化
    resetComicCache(comicId) {
        let id = String(comicId || "");
        if (!id) return false;
        let hit = 0;
        // v2.29.2 修正：快取 key 是【圖片目錄】（例 /Manual/jARSPL8b/mcf4HZLK），
        // 目錄名裡沒有漫畫 id → 舊版用 id 匹配永遠清不到。
        // 正確做法：由這部漫畫每章的封面路徑推導出目錄，再逐一清除。
        let covers = this._coverCache[id] || null;
        if (covers) {
            for (let cid in covers) {
                let dir = String(covers[cid]).replace(/\/[^\/]+$/, "");
                if (this._pageCache[dir] !== undefined) {
                    delete this._pageCache[dir];
                    hit++;
                }
                delete this._verified[dir];
                // 官方順序快取（記憶體 + 持久化）
                delete this._officialCache[cid];
                try { this.saveData("officialPics_" + cid, ""); } catch (e) {}
            }
        }
        try { delete this._coverCache[id]; delete this._orderCache[id]; delete this._epMap[id]; delete this._coverById[id]; } catch (e) {}
        // 保險：任何路徑剛好含此 id 的也清掉
        for (let dir in this._pageCache) {
            if (dir.indexOf(id) >= 0) {
                delete this._pageCache[dir];
                delete this._verified[dir];
                hit++;
            }
        }
        this.persistPages();
        return hit;
    }

    // 官方順序快取: chapterId -> [url]
    _officialCache = {};

    // 章節封面快取: comicId -> {chapterId: coverPath}
    _coverCache = {};
    // 章節順序: comicId -> [章節序號 key...]
    _orderCache = {};
    // 章節序號 key -> 真正章節 id（v2.33.4：key 改用序號，見 loadInfo 註解）
    _epMap = {};
    // One source-instance seed for chapter names and Lizi created_at dates.
    // Tencent likes are deliberately kept outside this cache.
    _chapterInfoCache = {};
    _chapterInfoFlights = {};
    // 真正章節 id -> 封面路徑（舊資料 / 舊 epId 回退用）
    _coverById = {};
    // 章節頁數快取: dir -> pageCount (記憶體)
    _pageCache = {};

    // 已逐頁校驗過的章節: dir -> [有效頁碼]（下載/二次閱讀用，避免缺頁導致 404）
    _verified = {};

    // 持久化快取 (跨啟動), 用宿主的 saveData/loadData
    persistPages() {
        try {
            let obj = {};
            let n = 0;
            for (let k in this._pageCache) { obj[k] = this._pageCache[k]; n++; if (n > 800) break; }
            this.saveData("pageCounts", JSON.stringify(obj));
        } catch (e) {}
    }
    loadPersistedVerified() {
        try {
            let raw = this.loadData("verifiedPages");
            if (raw) {
                let obj = JSON.parse(raw);
                for (let k in obj) this._verified[k] = obj[k];
            }
        } catch (e) {}
    }

    loadPersistedPages() {
        try {
            let raw = this.loadData("pageCounts");
            if (raw) {
                let obj = JSON.parse(raw);
                for (let k in obj) this._pageCache[k] = obj[k];
            }
        } catch (e) {}
    }

    // v2.29.0：取官方章節圖片順序（需要登入憑證）
    // 有些章節是人工上傳、檔名編號與閱讀順序不一致（例：第153话 官方順序是
    // 1..12, 49, 13, 14...），只有官方接口回的 pics 才是正確順序。
    async officialPics(chapterId) {
        // 沒有章節 id 就不要發請求（日誌曾出現 chapter/v3/null）
        if (chapterId === null || chapterId === undefined || String(chapterId) === "") return null;
        let token = "";
        try { token = String(this.loadSetting("authToken") || "").trim(); } catch (e) {}
        token = token.replace(/^jwt:\s*/i, "").replace(/^Bearer\s+/i, "").trim();
        if (!token) return null;
        let key = "officialPics_" + String(chapterId);
        // 失敗冷卻：接口掛掉/限流時不要每開一章都卡一次
        try {
            let until = parseInt(this.loadData("officialPicsSignedCooldown") || "0", 10) || 0;
            if (Date.now() < until) return null;
        } catch (e) {}
        if (this._officialCache[String(chapterId)]) {
            return this.officialImageUrls(this._officialCache[String(chapterId)]);
        }
        // 持久化快取：官方順序不會變，抓過一次就存起來
        //（這個接口會消耗帳號的閱讀額度，別重複抓）
        try {
            let saved = this.loadData(key);
            if (saved) {
                let arr = JSON.parse(saved);
                if (arr && arr.length) {
                    arr = arr.map(x => this.officialImagePath(x));
                    this._officialCache[String(chapterId)] = arr;
                    try { this.saveData(key, JSON.stringify(arr)); } catch (_) {}
                    return this.officialImageUrls(arr);
                }
            }
        } catch (e) {}
        try {
            let res = null;
            const bases = [Lizimh._useFallback ? Lizimh.apiFallback : Lizimh.api,
                           Lizimh._useFallback ? Lizimh.api : Lizimh.apiFallback].filter((v, i, a) => a.indexOf(v) === i);
            for (let bi = 0; bi < bases.length && (!res || res.status !== 200); bi++) {
                try {
                    res = await Network.get(
                        bases[bi] + Lizimh.signedPath("/app/api/chapter/v3/" + chapterId),
                        Lizimh.apiHeaders({ "authorization": token }));
                    if (res && res.status === 200) Lizimh._useFallback = bases[bi] === Lizimh.apiFallback;
                } catch (e) {
                    res = null;
                }
            }
            if (!res || res.status !== 200) {
                try { this.saveData("officialPicsSignedCooldown", String(Date.now() + 10 * 60 * 1000)); } catch (e) {}
                return null;
            }
            if (!res || res.status !== 200) return null;
            let data = JSON.parse(res.body);
            let pics = (data && data.data && data.data.pics) || [];
            if (!pics.length) return null;
            let out = pics.map((x) => this.officialImagePath(x));
            this._officialCache[String(chapterId)] = out;
            try { this.saveData(key, JSON.stringify(out)); } catch (e) {}
            return this.officialImageUrls(out);
        } catch (e) {
            return null;
        }
    }

    // v2.33.4：epId（章節序號 key）→ 真正章節 id。
    // 舊資料（歷史紀錄／下載佇列裡存的是章節 id）沒有對應就原樣返回，
    // 這樣舊書籤照樣能載入，只是顯示位置按序號算。
    resolveEp(comicId, epId) {
        const m = this._epMap[String(comicId)];
        const k = String(epId);
        return (m && m[k]) ? m[k] : k;
    }

    // v2.33.2：背景預取「下一話」——讀者切下一話時就不用現場探測/等接口。
    // （官方 App 也是這樣做，所以它切話幾乎秒開。）
    async warmNext(comicId, epId) {
        try {
            let order = this._orderCache[String(comicId)];
            if (!order || !order.length) {
                await this.chapterCovers(comicId);
                order = this._orderCache[String(comicId)];
            }
            if (!order || !order.length) return;
            let idx = order.indexOf(String(epId));
            if (idx < 0 || idx + 1 >= order.length) return;
            let nextId = order[idx + 1];
            // ① 有 JWT → 先抓官方順序（最準且不用探測）
            let ok = false;
            try {
                let official = await this.officialPics(this.resolveEp(comicId, nextId));
                ok = !!(official && official.length);
            } catch (e) {}
            if (ok) return;
            // ② 沒官方 → 至少把頁數快取預熱（背景探測，不阻塞當前章節）
            let covers = this._coverCache[String(comicId)] || null;
            let cover = covers ? covers[nextId] : null;
            if (!cover) return;
            let m = String(cover).match(/^(.*)\/(\d+)\.([A-Za-z0-9]+)$/);
            if (!m) return;
            let dir = m[1], coverPage = parseInt(m[2]) || 1, ext = m[3];
            let maxPages = 300;
            try { maxPages = parseInt(this.loadSetting("maxPages") || "300"); } catch (e) {}
            if (this._verified[m[1]]) return;
            await this.probePages(dir, ext, maxPages, coverPage);
        } catch (e) {}
    }

    async chapterCovers(comicId) {
        if (this._coverCache[comicId]) return this._coverCache[comicId];
        let data = await Lizimh.getJson(`/app/api/v2/detail/${comicId}`);
        let map = {};
        const epMap = this._epMap[String(comicId)] || null;
        const rev = {};
        if (epMap) for (let k in epMap) rev[epMap[k]] = k;
        for (let ch of data.chapters || []) {
            if (ch.cover) {
                const cid = String(ch.id);
                map[rev[cid] || cid] = ch.cover;
            }
        }
        this._coverCache[comicId] = map;
        return map;
    }

    // 由 cover 路徑推導同目錄下的全部頁面
    //  優化要點 (實測):
    //   1. GET + Range: 單次 ~116ms, 遠快於 HEAD 的 ~560ms
    //   2. 並行上限 6 (HTTP/1.1 每主機連接數): 超過會排隊反而變慢
    //   3. 先按 1,2,4,8,16,32 跨度並行探一次夾出區間, 再在區間內並行細分
    async probePages(dir, ext, maxPages, coverPage) {
        const url = (i) => this.lineAbs(dir + "/" + i + "." + ext);
        const headers = {
            "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
            "Range": "bytes=0-0",
        };
        const LIMIT = 6;
        // 單頁存在性: GET + Range, 200/206 = 存在, 404 = 不存在
        // 關鍵：CDN 對「不存在的頁」會回 HTTP 200 + 82 字節占位圖，
        // 所以必須用尺寸判斷，否則探測出的總頁數會虛高（下載就會 404）
        const isReal = (res) => {
            if (res.status === 206) return true;          // Range 命中 = 真圖
            if (res.status !== 200) return false;
            let len = 0;
            try {
                let h = res.headers || {};
                let cl = h["content-length"] || h["Content-Length"] || h["Content-length"];
                if (cl !== undefined) len = parseInt(cl, 10) || 0;
            } catch (e) {}
            if (!len && res.body) len = res.body.length;
            return len >= 1024;
        };
        const exists = async (i) => {
            for (let attempt = 0; attempt < 3; attempt++) {
                try {
                    let res = await Network.sendRequest("GET", url(i), headers);
                    if (res.status === 404 || res.status === 403 || res.status === 400) return false;
                    if (res.status === 429 || res.status === 503) { await this.sleep(200 * (attempt + 1)); continue; }
                    return isReal(res);
                } catch (e) { await this.sleep(100 * (attempt + 1)); }
            }
            return null;
        };
        // 分批並行 (最多 LIMIT 個同時)
        const probeAll = async (idxs) => {
            let out = [];
            for (let i = 0; i < idxs.length; i += LIMIT) {
                let chunk = idxs.slice(i, i + LIMIT);
                let r = await Promise.all(chunk.map((x) => exists(x)));
                out = out.concat(r);
                if (r.some((x) => x === false)) break;   // 已找到邊界, 不必再掃
            }
            return out;
        };
        const build = (n) => { let o = []; for (let i = 1; i <= n; i++) o.push(url(i)); return o; };

        if (this._verified[dir] && this._verified[dir].length) {
            return this._verified[dir].slice();
        }
        if (this._pageCache[dir] && !this._verified[dir]) {
            // 快取只當「起點」，回傳前一定要驗證：
            // 舊版探測曾把 CDN 的 82 字節佔位圖當成真圖，偏大的頁數已被
            // 持久化 → 直接回傳就會給出「超出真實結尾」的頁面 → 下載 404
            // （閱讀器有 fallback 能忍，下載器一錯就整條失敗）。
            const cached = this._pageCache[dir];
            const lastOk = await exists(cached);
            if (lastOk === true) {
                const nextGone = await exists(cached + 1);
                // 只有「下一頁也連續不存在」才相信快取；否則丟掉重探
                //（單頁缺失可能只是抖動，重探會給出正確的完整清單）
                const nextGone2 = nextGone === false ? await exists(cached + 2) : null;
                if (nextGone === false && nextGone2 === false) {
                    this._verified[dir] = build(cached);
                    this._pageCache[dir] = cached;
                    return this._verified[dir].slice();
                }
            }
            // 校驗不通過：丟掉舊快取，走完整探測
            delete this._pageCache[dir];
        }

        // v2.31.2（用戶要求）：每一章都當成全新章節 → 一律從第 1 頁開始探測。
        // 舊版會拿「本章封面圖的頁碼」當起點（例：封面是第 68 頁就從 68 開始），
        // 但封面頁碼可能大於實際總頁數（人工上傳的章節很常見）→ 探測起點錯誤
        // 就會找不到真正的末頁。改成一律從 1 開始，只往後推。
        // 封面頁碼（coverPage）不使用；每章一律從第 1 頁重新探測

        // v2.33.0（用戶建議的優化）：
        // 第一輪：一次並行探 1,25,50,75,…,maxPages（步長 25，最多十幾個請求）
        //         → 找出最後一個「存在」的頁碼 lastOk
        // 第二輪：在 (lastOk, lastOk+25) 這個小區間內【一次全部並行】探完
        // 兩輪就定位到真實末頁，比舊版「多輪二分」快好幾倍。
        const stride = 25;
        const grid = [];
        for (let n = 1; n <= maxPages; n += stride) grid.push(n);
        if (grid[grid.length - 1] !== maxPages) grid.push(maxPages);
        const gridRes = await Promise.all(grid.map((n) => exists(n)));
        let lastOk = 0;
        for (let k = 0; k < grid.length; k++) {
            if (gridRes[k] === true) {
                lastOk = grid[k];
            } else if (gridRes[k] === false && lastOk > 0) {
                break;   // 已經明確越過末頁，不必再往後看
            }
        }
        if (lastOk < 1) lastOk = 1;
        const hiBase = Math.min(lastOk + stride, maxPages + 1);
        const inner = [];
        for (let n = lastOk + 1; n < hiBase; n++) inner.push(n);
        if (inner.length) {
            const innerRes = await Promise.all(inner.map((n) => exists(n)));
            for (let k = 0; k < innerRes.length; k++) {
                if (innerRes[k] === true) lastOk = inner[k];
            }
        }
        let lo = lastOk;
        if (lo < 1) lo = 1;

        // ===== v2.27.0 修正：頁數寧可多算，絕不少算 =====
        // 舊版會把「探測失敗的頁」從清單中刪掉 —— 但探測失敗多半只是 CDN
        // 抖動（或 429 限流），刪一頁會讓它之後的所有頁整章錯位（用戶反饋：
        // 第153話之後圖片順序完全混亂）。現在改成：
        //   1) 二分之後再向後多探 5 頁，確認真的到底；
        //   2) 只有【連續兩頁】都明確不存在，才承認 lo 是最後一頁；
        //   3) 任何探測失敗都不再刪頁（個別頁真的壞了，由 resolvePageUrl
        //      逐頁換線路/換擴展名處理，或閱讀器重試）。
        let scan = lo;
        for (let k = 0; k < 5; k++) {
            let e = await exists(scan + 1);
            if (e === true) { scan = scan + 1; continue; }
            break;
        }
        {
            const e1 = await exists(scan + 1);
            const e2 = e1 === false ? await exists(scan + 2) : null;
            if (e1 === true || (e1 === null && e2 === true)) {
                // 真的還有 → 逐步往後推到邊界
                let cursor = scan + 1;
                for (let k = 0; k < 10; k++) {
                    let e = await exists(cursor);
                    if (e === true) { cursor = cursor + 1; continue; }
                    break;
                }
                scan = Math.max(scan, cursor - 1);
            } else if (e1 === false && e2 === false) {
                // 連續兩頁缺失 → 確認到底
            } else if (e1 === false && e2 !== false) {
                // 第一頁缺失但下一頁還在（可疑）→ 保守多算一頁
                scan = scan + 1;
            }
        }
        lo = scan;
        // v2.33.3：有些章節的頁碼不是從 1 開始（實測某日漫第1~4頁是 404，
        // 第 5 頁才開始）→ 舊版固定從 1 開始，第一張圖就 404，閱讀器卡死。
        // 這裡往前探 1~10 頁，找出第一張真正存在的頁當起點。
        let firstOk = 1;
        {
            const head = [];
            const headMax = Math.min(10, lo);
            for (let n = 1; n <= headMax; n++) head.push(n);
            const headRes = await Promise.all(head.map((n) => exists(n)));
            let found = 0;
            for (let k = 0; k < headRes.length; k++) {
                if (headRes[k] === true) { found = head[k]; break; }
            }
            if (found > 0) firstOk = found;
        }
        let valid = [];
        for (let i = firstOk; i <= lo; i++) valid.push(i);
        this._pageCache[dir] = lo;
        this.persistPages();
        this.scheduleVerify(dir, ext, lo);
        // 背景預取下一話（fire-and-forget，不阻塞本次回傳）
        try { this.warmNext(comicId, epId); } catch (e) {}
        let imgs = [];
        for (let i of valid) imgs.push(url(i));
        return imgs;
    // 背景預取下一話（fire-and-forget，不影響本次回傳）
    // 放在這裡而不是 loadEp 開頭，是為了讓「當前章節」優先拿到結果。
    }

    scheduleVerify(dir, ext, total) {
        if (this._verified[dir]) return;
        let self = this;
        try {
            setTimeout(() => {
                self.verifyAllPages(dir, ext, total);
            }, 700);
        } catch (e) {}
    }

    // 逐頁解析：找出「這一頁」真實可用的 URL（哪條線路 + 哪個擴展名）
    // 目的：不因某條 CDN 缺頁就丟掉該頁，改為到其他線路/擴展名上找到它
    async resolvePageUrl(dir, ext, i) {
        const exts = [];
        for (let e of [ext, "jpg", "webp", "jpeg", "png"]) {
            if (e && exts.indexOf(e) < 0) exts.push(e);
        }
        const headers = {
            "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
            "Range": "bytes=0-0",
        };
        const ok = async (u) => {
            try {
                let r = await Network.sendRequest("GET", u, headers);
                if (r.status === 206) return true;         // Range 命中 = 真圖
                if (r.status !== 200) return false;
                // 200：可能是占位小圖，用長度判斷（<1KB 視為無效）
                let len = 0;
                try {
                    let h = r.headers || {};
                    let raw = h["content-length"] || h["Content-Length"] ||
                              (h["Content-Length"] === undefined ? undefined : h["Content-Length"]);
                    if (raw !== undefined) len = parseInt(raw, 10) || 0;
                } catch (e) {}
                if (!len && r.body) len = r.body.length;
                return len >= 1024;
            } catch (e) {
                return false;
            }
        };
        // 先直連線路 × 各擴展名
        for (let li = 0; li < Lizimh.lines.length; li++) {
            if (Lizimh.lines[li].proxy) continue;
            for (let e of exts) {
                let u = this.lineAbs(dir + "/" + i + "." + e, li);
                if (await ok(u)) return u;
            }
        }
        // 再用代理線路兜底
        for (let li = 0; li < Lizimh.lines.length; li++) {
            if (!Lizimh.lines[li].proxy) continue;
            for (let e of exts) {
                let u = this.lineAbs(dir + "/" + i + "." + e, li);
                if (await ok(u)) return u;
            }
        }
        return null;
    }

    // 逐頁解析全章（6 並行），得到「每頁都能用」的完整 URL 清單並持久化
    async verifyAllPages(dir, ext, total) {
        try {
            let urls = [];
            let missing = [];
            const B = 6;
            for (let start = 1; start <= total; start += B) {
                const chunk = [];
                for (let i = start; i < start + B && i <= total; i++) chunk.push(i);
                const res = await Promise.all(
                    chunk.map((i) => this.resolvePageUrl(dir, ext, i))
                );
                for (let k = 0; k < chunk.length; k++) {
                    if (res[k]) urls.push(res[k]);
                    else missing.push(chunk[k]);
                }
                await this.sleep(40);
            }
            this._verified[dir] = urls;
            this.persistVerified();
            if (missing.length) {
                console.log("[lizimh] " + dir + " 有 " + missing.length +
                    " 頁在所有線路都找不到: " + missing.slice(0, 12).join(","));
            } else {
                console.log("[lizimh] " + dir + " 全 " + urls.length + " 頁解析完成（無缺頁）");
            }
        } catch (e) {}
    }

    persistVerified() {
        try {
            let n = 0, obj = {};
            for (let k in this._verified) { obj[k] = this._verified[k]; if (++n > 60) break; }
            this.saveData("verifiedPages", JSON.stringify(obj));
        } catch (e) {}
    }

    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    comic = {
        loadInfo: async (id) => {
            id = String(id);
            if (this._chapterInfoFlights[id]) return this._chapterInfoFlights[id];
            const infoFlight = (async () => {
            let data = await Lizimh.getJson(`/app/api/v2/detail/${id}`);
            let chapters = {};
            let covers = {};
            let chapterCovers = {};
            let chapterMetadata = {};
            // v2.33.4 關鍵修正：章節 key 必須是「章節序號」，不能是章節 id。
            // ECMAScript 規定物件 key 只要是整數字串，列舉時一律按【數值升序】，
            // 插入順序完全無效 —— 用章節 id 當 key 時，後期補上/重傳的章節
            // （id 比前後都大）會被自動搬到後面，造成章節清單亂序。
            // 實測「魔皇大管家」：原順序 72,73,74… 變成 72,74,…,85,
            // 《通知》,89,91,[73,83,86,87,88,90],92…（正是使用者看到的樣子）
            const numOf = (ch) => {
                let o = parseInt(ch.order);
                if (isFinite(o) && o > 0) return o;
                const m = String(ch.name || "").match(/第\s*(\d+)\s*[话話]/);
                return m ? parseInt(m[1]) : 0;
            };
            let raw = (data.chapters || []).slice();
            raw.sort((a, b) => (numOf(a) || 1e9) - (numOf(b) || 1e9));
            let order = [];
            let epMap = {};
            let coverById = {};
            let prevOrder = 0;
            // 章節封面：源站每個章節都帶一張「該章內頁」路徑（如 /2/58342/2202527/25.jpg），
            // 直接拿它當封面（就是漫畫裡的一張圖）。沒有 cover 的章節沿用最近一張，
            // 這樣「無論如何都有封面」而不是空白 —— 但載入內頁用的 covers 只放真正屬於
            // 該章的路徑，避免探測到別章的目錄。
            let lastCover = "";
            for (let ch of raw) {
                let o = numOf(ch);
                if (!o || o <= prevOrder) o = prevOrder + 1; // key 唯一且嚴格遞增
                prevOrder = o;
                let key = String(o);
                let chId = String(ch.id);
                epMap[key] = chId;
                coverById[chId] = ch.cover || "";
                chapters[key] = ch.name || `第${o}话`;
                // Lizi chapter creation/ingestion date, not Tencent publication date.
                if (typeof ch.created_at === "string" && ch.created_at) {
                    chapterMetadata[key] = { updateTime: ch.created_at, dateSource: "lizi" };
                }
                if (ch.cover) {
                    covers[key] = ch.cover;
                    lastCover = ch.cover;
                }
                if (lastCover) chapterCovers[key] = this.abs(lastCover);
                order.push(key);
            }
            this._epMap[String(id)] = epMap;
            this._coverById[String(id)] = coverById;
            this._coverCache[String(id)] = covers;
            this._orderCache[String(id)] = order;
            let lastIso = raw.length ? raw[raw.length - 1].created_at : "";
            let tags = {
                "作者": (data.author || "").split(",").filter((t) => t),
                "标签": (data.tags || "").split(",").filter((t) => t),
                "状态": [Lizimh.statusByLastUpdate(lastIso)],
            };
            if (data.score && Number(data.score) > 0) tags["评分"] = ["评分" + data.score];

            const details = new ComicDetails({
                title: data.name || "",
                cover: this.abs(data.picY || data.picX),
                description: data.content || "",
                tags: tags,
                chapters: chapters,
                chapterCovers: chapterCovers,
                chapterMetadata: chapterMetadata,
                stars: data.score ? Number(data.score) : null,
                updateTime: lastIso ? Lizimh.fmtDate(lastIso) : null,
            });
            this._chapterInfoCache[id] = details;
            return details;
            })();
            this._chapterInfoFlights[id] = infoFlight;
            infoFlight.then(() => { if (this._chapterInfoFlights[id] === infoFlight) delete this._chapterInfoFlights[id]; }, () => { delete this._chapterInfoFlights[id]; });
            return infoFlight;
        },

        loadEp: async (comicId, epId) => {
            // A restored reader may load a chapter before loadInfo has run in
            // this source instance. Rebuild the mapping before resolving it.
            if (!this._epMap[String(comicId)]) {
                await this.comic.loadInfo(comicId);
            }
            // v2.33.4：epId 現在是章節序號，先換回真正章節 id
            const chId = this.resolveEp(comicId, epId);
            // v2.29.0：設定了官方憑證 → 直接用官方順序（最準，解決亂序章節）
            try {
                const official = await this.officialPics(chId);
                if (official && official.length) {
                    try { this.warmNext(comicId, epId); } catch (e) {}
                    return { images: official };
                }
            } catch (e) {}
            let covers = await this.chapterCovers(comicId);
            let cover = covers[String(epId)];
            if (!cover) {
                const byId = this._coverById[String(comicId)] || {};
                cover = byId[chId] || null; // 舊 epId（章節 id）的回退
            }
            if (!cover) throw new Error("找不到该章节的图片路径");
            // 形如 /102/58342/2fd5.../6c4b.../97.webp 或 /2/59726/2770805/16.jpg
            let m = String(cover).match(/^(.*)\/(\d+)\.([A-Za-z0-9]+)$/);
            if (!m) throw new Error("章节路径格式异常: " + cover);
            let dir = m[1], ext = m[3], coverPage = parseInt(m[2]) || 1;
            let maxPages = 300;
            try { maxPages = parseInt(this.loadSetting("maxPages") || "300"); } catch (e) {}
            let images = await this.probePages(dir, ext, maxPages, coverPage);
            if (!images.length) throw new Error("该章节图片探测失败");
            let line = this.currentLine();
            for (let u of images) {
                this._imgLine[u] = line;
                this._imgPath[u] = u.substring(Lizimh.lines[line].url.length);
            }
            return { images: images };
        },

        onImageLoad: (url, comicId, epId) => {
            let self = this;
            return {
                headers: {
                    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
                },
                onLoadFailed: () => {
                    let alt = self.nextLineUrl(url);
                    if (!alt) return undefined;
                    return { url: alt };
                },
            };
        },
        onThumbnailLoad: (url) => { return {}; },
    };
}

// Local test repair, 2026-10-31. No account creation, ad operations or fabricated manifests.
(() => {
    const proto = Lizimh.prototype;
    const originalInit = proto.init;
    const ttl = 5 * 60 * 1000;
    const validArray = value => Array.isArray(value) && value.length > 0 && value.length <= 2000 && value.every(x => typeof x === "string" && x.length < 4096);
    const header = (headers, key) => {
        for (const name of Object.keys(headers || {})) if (name.toLowerCase() === key) return String(headers[name]);
        return "";
    };
    const oldApiHeaders = Lizimh.apiHeaders;
    Lizimh.apiHeaders = extra => Object.assign({}, oldApiHeaders(extra), { "cache-time": "no" });

    proto.loadSetting = function (key) {
        const fallback = this.settings && this.settings[key] ? this.settings[key].default : null;
        if (!this._repairReady) return fallback;
        return ComicSource.prototype.loadSetting.call(this, key) ?? fallback;
    };

    proto.installRepair = function () {
        this._repairReady = false;
        this._catalogEpoch = {};
        this._directoryEpoch = {};
        this._verifiedAt = {};
        this._pageStart = {};
        this._identities = {};
        this._catalogRows = {};
        this._readerFlights = {};
        this._verifyFlights = {};
        this._officialFlights = {};
        this._officialAt = {};
        this._officialFailure = {};
        this._officialEpoch = {};
        this._officialCredential = "";
        this._requestQueue = [];
        this._requestActive = 0;
        this._prefetchGeneration = 0;
        this._cacheSchema = 3;
        this.comic.loadInfo = id => this.repairedInfo(id);
        this.comic.loadEp = (id, ep) => this.repairedChapter(id, ep);
        this.comic.onImageLoad = url => {
            const seen = new Set([url]);
            return { headers: { "User-Agent": "Mozilla/5.0", "Referer": "https://www.lizimh.com/" }, onLoadFailed: () => {
                const next = this.nextLineUrl(url);
                if (!next || seen.has(next) || seen.size >= Lizimh.lines.length) return undefined;
                seen.add(next); url = next;
                return { url: next, headers: { "User-Agent": "Mozilla/5.0", "Referer": "https://www.lizimh.com/" } };
            } };
        };
        this.settings.clearRepairCaches = { title: "清理阅读缓存", type: "callback", buttonText: "清理后重新加载", callback: () => {
            this.clearRepairCaches(); UI.showMessage("阅读缓存已清理，请重新打开作品目录和章节。");
        } };
        this.settings.prefetchNextV3 = { title: "预取下一章", type: "select", options: [{ value: "off", text: "关闭（省流量）" }, { value: "on", text: "仅预取旧格式章节" }], default: "off" };
    };

    proto.init = async function () {
        this._repairReady = true;
        await originalInit.call(this);
    };

    proto.catalogIdentity = function (comicId) {
        if (this._identities[comicId]) return this._identities[comicId];
        let map = {};
        try { const saved = JSON.parse(this.loadData("chapterIdentityV3_" + comicId) || "{}");
            if (saved && typeof saved === "object" && !Array.isArray(saved)) {
                const used = new Set();
                for (const id of Object.keys(saved)) if (/^\d{1,20}$/.test(id) && /^\d{1,10}$/.test(String(saved[id])) && !used.has(String(saved[id]))) {
                    map[id] = String(saved[id]); used.add(String(saved[id]));
                }
            }
        } catch (_) {}
        this._identities[comicId] = map;
        return map;
    };

    proto.repairedInfo = async function (comicId) {
        const id = String(comicId);
        if (!/^\d{1,20}$/.test(id)) throw new Error("栗子：作品 ID 无效，请重新搜索作品。");
        if (this._chapterInfoFlights[id]) return this._chapterInfoFlights[id];
        const epoch = this._catalogEpoch[id] || 0;
        const flight = (async () => {
            const data = await Lizimh.getJson("/app/api/v2/detail/" + id);
            if (!data || !Array.isArray(data.chapters) || !data.chapters.length) throw new Error("栗子：作品详情没有取得有效目录，请稍后刷新。");
            if ((this._catalogEpoch[id] || 0) !== epoch) throw new Error("栗子：目录缓存已清理，请重新打开作品。");
            const number = row => { const n = Number(row.order); return Number.isFinite(n) && n > 0 ? n : 1e12; };
            const rows = data.chapters.slice().sort((a, b) => number(a) - number(b));
            const ids = new Set();
            for (const row of rows) {
                const id = String(row && row.id || "");
                if (!/^\d{1,20}$/.test(id) || ids.has(id)) throw new Error("栗子：目录章节 ID 缺失或重复，未替换已有目录。");
                ids.add(id);
            }
            const identities = this.catalogIdentity(id), used = new Set(Object.values(identities));
            let maximum = Math.max(0, ...Array.from(used, Number));
            const firstImport = used.size === 0;
            let previous = 0;
            const chapters = new Map(), covers = {}, byId = {}, epMap = {}, metadata = {}, chapterCovers = {}, rowsById = {}, order = [];
            for (const row of rows) {
                const chapterId = String(row.id);
                let key = identities[chapterId];
                if (!key) {
                    let candidate = firstImport ? parseInt(row.order, 10) : maximum + 1;
                    if (!Number.isFinite(candidate) || candidate <= 0 || candidate <= previous && firstImport) candidate = previous + 1;
                    while (used.has(String(candidate))) candidate++;
                    key = String(candidate); identities[chapterId] = key; used.add(key); maximum = Math.max(maximum, candidate); previous = candidate;
                }
                const cover = typeof row.cover === "string" ? row.cover : "";
                epMap[key] = chapterId; byId[chapterId] = cover; rowsById[chapterId] = row;
                chapters.set(key, String(row.name || "第" + key + "话")); order.push(key);
                if (cover) { covers[key] = cover; chapterCovers[key] = this.abs(cover); }
                if (typeof row.created_at === "string" && row.created_at) metadata[key] = { updateTime: row.created_at, dateSource: "lizi" };
            }
            this._epMap[id] = epMap; this._coverById[id] = byId; this._coverCache[id] = covers;
            this._orderCache[id] = order; this._catalogRows[id] = rowsById;
            this.saveData("chapterIdentityV3_" + id, JSON.stringify(identities));
            const dates = rows.map(row => row.created_at).filter(value => typeof value === "string" && value).sort();
            const lastDate = dates.length ? dates[dates.length - 1] : "";
            const info = new ComicDetails({ title: String(data.name || ""), cover: this.abs(data.picY || data.picX), description: String(data.content || ""),
                tags: { "作者": String(data.author || "").split(",").filter(Boolean), "标签": String(data.tags || "").split(",").filter(Boolean), "状态": [this.statusFromData(data, lastDate)] },
                chapters, stars: Number(data.score) || null, updateTime: lastDate ? Lizimh.fmtDate(lastDate) : null });
            info.chapterCovers = chapterCovers; info.chapterMetadata = metadata;
            this._chapterInfoCache[id] = info;
            return info;
        })();
        this._chapterInfoFlights[id] = flight;
        try { return await flight; } finally { if (this._chapterInfoFlights[id] === flight) delete this._chapterInfoFlights[id]; }
    };

    proto.statusFromData = function (data, date) {
        // Keep the prior site's display convention rather than assume isend semantics.
        return Lizimh.statusByLastUpdate(date);
    };

    proto.chapterCovers = async function (id) {
        id = String(id);
        if (!this._coverCache[id]) await this.comic.loadInfo(id);
        return this._coverCache[id] || {};
    };

    proto.resetComicCache = function (comicId) {
        const id = String(comicId || "");
        if (!id) return false;
        this._catalogEpoch[id] = (this._catalogEpoch[id] || 0) + 1;
        this._prefetchGeneration++;
        const chapterIds = new Set(Object.values(this._epMap[id] || {}));
        for (const chapterId of Object.keys(this._coverById[id] || {})) chapterIds.add(chapterId);
        let hit = 0;
        for (const cover of Object.values(this._coverById[id] || {})) {
            const dir = this.officialImagePath(cover).replace(/\/[^/]*$/, "");
            this._directoryEpoch[dir] = (this._directoryEpoch[dir] || 0) + 1;
            delete this._pageCache[dir]; delete this._verified[dir]; delete this._verifiedAt[dir]; delete this._pageStart[dir]; hit++;
        }
        for (const chapterId of chapterIds) {
            this._officialEpoch[chapterId] = (this._officialEpoch[chapterId] || 0) + 1;
            delete this._officialFlights[chapterId];
            delete this._officialCache[chapterId]; delete this._officialAt[chapterId]; delete this._officialFailure[chapterId];
            this.saveData("officialPics_" + chapterId, "");
        }
        delete this._coverCache[id]; delete this._orderCache[id]; delete this._epMap[id]; delete this._coverById[id];
        delete this._catalogRows[id]; delete this._chapterInfoCache[id]; delete this._chapterInfoFlights[id];
        this.persistVerified(); this.persistPages();
        return hit;
    };

    proto.clearRepairCaches = function () {
        for (const id of Object.keys(this._epMap)) this.resetComicCache(id);
        this._prefetchGeneration++;
        this._verified = {}; this._verifiedAt = {}; this._pageCache = {}; this._pageStart = {};
        this._officialCache = {}; this._officialAt = {}; this._chapterInfoCache = {};
        this.saveData("verifiedPages", ""); this.saveData("pageCounts", ""); this.persistVerified();
    };

    proto.persistPages = function () { /* Discovery counts are not evidence of completeness; do not persist them. */ };
    proto.loadPersistedPages = function () { this._pageCache = {}; };
    proto.loadPersistedVerified = function () {
        try {
            const saved = JSON.parse(this.loadData("verifiedPagesV3") || "{}");
            if (saved.schema !== 3 || !Array.isArray(saved.entries)) return;
            for (const item of saved.entries.slice(-60)) if (typeof item.dir === "string" && validArray(item.urls) && Number.isFinite(item.time) && Date.now() - item.time >= 0 && Date.now() - item.time < ttl) {
                this._verified[item.dir] = item.urls; this._verifiedAt[item.dir] = item.time;
                this._pageStart[item.dir] = Number(item.start) || 1;
            }
        } catch (_) {}
    };
    proto.persistVerified = function () {
        const entries = Object.keys(this._verified).filter(dir => validArray(this._verified[dir]) && Date.now() - (this._verifiedAt[dir] || 0) < ttl)
            .map(dir => ({ dir, urls: this._verified[dir].map(url => this.officialImagePath(url)), time: this._verifiedAt[dir], start: this._pageStart[dir] || 1 }))
            .sort((a, b) => a.time - b.time).slice(-60);
        this.saveData("verifiedPagesV3", JSON.stringify({ schema: 3, entries }));
    };

    proto.requestImage = function (url) {
        const headers = { "User-Agent": "Mozilla/5.0", "Range": "bytes=0-0", "cache-time": "no" };
        return new Promise((resolve, reject) => {
            const entry = { url, resolve, reject, expired: false };
            setTimeout(() => { entry.expired = true; reject(new Error("栗子：图片连接超时，未返回不完整章节。")); }, 18000);
            this._requestQueue.push(entry); this.drainImageQueue(headers);
        });
    };
    proto.drainImageQueue = function (headers) {
        while (this._requestActive < 6 && this._requestQueue.length) {
            const entry = this._requestQueue.shift();
            if (entry.expired) continue;
            this._requestActive++;
            Promise.resolve().then(() => Network.sendRequest("GET", entry.url, headers)).then(value => {
                if (!entry.expired) entry.resolve(value);
            }, error => { if (!entry.expired) entry.reject(error); }).finally(() => {
                entry.expired = true; this._requestActive--; this.drainImageQueue(headers);
            });
        }
    };

    proto.imageState = async function (url) {
        let response;
        for (let attempt = 0; attempt < 2; attempt++) {
            try { response = await this.requestImage(url); } catch (_) { throw new Error("栗子：图片连接失败或超时，请稍后重试。"); }
            if (response.status !== 429 && response.status !== 503) break;
            if (attempt === 0) await this.sleep(400);
        }
        const status = Number(response.status);
        if (status === 404 || status === 410) return false;
        if (status === 401 || status === 403) throw new Error("栗子：图片线路拒绝访问（HTTP " + status + "），不能将其当成章节末尾。");
        if (status !== 200 && status !== 206) throw new Error("栗子：图片线路 HTTP " + status + "，请重试或在源设置中更换可用线路。");
        const headers = response.headers || {}, type = header(headers, "content-type");
        const range = header(headers, "content-range").match(/^bytes\s+0-0\/(\d+)$/i);
        const size = status === 206 && range ? Number(range[1]) : Number(header(headers, "content-length")) || (response.buffer ? response.buffer.byteLength : 0);
        if (!/^image\/(?:jpeg|jpg|png|webp|gif|avif)(?:;|$)/i.test(type)) throw new Error("栗子：图片线路返回了非图片内容，未缓存为章节。");
        if (size > 0 && size <= 128) return false; // Known tiny missing-image placeholders.
        if (!Number.isFinite(size) || size <= 128 || status === 206 && !range) throw new Error("栗子：无法验证图片响应的实际长度，请稍后重试。");
        return true;
    };

    proto.resolvePageUrl = async function (dir, ext, page) {
        const extensions = Array.from(new Set([ext, "jpg", "webp", "jpeg", "png"]));
        for (let line = 0; line < Lizimh.lines.length; line++) for (const extension of extensions) {
            const url = this.lineAbs(dir + "/" + page + "." + extension, line);
            if (await this.imageState(url)) return url;
        }
        return null;
    };

    proto.probePages = async function (rawDir, ext, limit) {
        const dir = this.officialImagePath(rawDir);
        limit = Number(limit);
        if (!Number.isInteger(limit) || limit < 1 || limit > 600) throw new Error("栗子：页数上限设置无效。");
        const epoch = this._directoryEpoch[dir] || 0;
        const current = () => { if ((this._directoryEpoch[dir] || 0) !== epoch) throw new Error("栗子：章节缓存已清理，请重新打开。"); };
        const url = page => this.lineAbs(dir + "/" + page + "." + ext);
        const prior = this._verified[dir];
        if (validArray(prior) && Date.now() - (this._verifiedAt[dir] || 0) < ttl) {
            const normalized = prior.map(value => this.abs(value));
            const last = Number(this.officialImagePath(normalized[normalized.length - 1]).match(/\/(\d+)\.[A-Za-z0-9]+$/)?.[1]);
            if (last && last <= limit) {
                const [end, next, beyond] = await Promise.all([this.imageState(normalized[normalized.length - 1]), this.imageState(url(last + 1)), this.imageState(url(last + 2))]);
                current();
                if (end && !next && !beyond) return normalized;
            }
            delete this._verified[dir]; delete this._verifiedAt[dir]; this.persistVerified();
        }
        const seen = new Map();
        let first = 0, last = 0, ended = false;
        for (let start = 1; start <= limit + 2; start += 6) {
            const pages = [];
            for (let page = start; page < start + 6 && page <= limit + 2; page++) pages.push(page);
            const states = await Promise.all(pages.map(async page => [page, await this.imageState(url(page))]));
            current();
            for (const [page, exists] of states) { seen.set(page, exists); if (exists) { if (!first) first = page; last = page; } }
            if (!first && seen.size >= 10) throw new Error("栗子：未取得有效正文图片，请刷新目录或更换可用线路。");
            if (last > limit) throw new Error("栗子：章节超过当前页数上限，请在源设置中提高上限后重试；未返回半章。");
            if (first && seen.get(last + 1) === false && seen.get(last + 2) === false) { ended = true; break; }
        }
        if (!first || !ended) throw new Error("栗子：尚未确认章节末尾，请提高页数上限或稍后重试。");
        const images = [];
        for (let page = first; page <= last; page++) {
            let found = seen.get(page) ? url(page) : await this.resolvePageUrl(dir, ext, page);
            current();
            if (!found) throw new Error("栗子：正文第 " + page + " 页缺失，未缓存为完整章节，请稍后重试。");
            images.push(found);
        }
        this._pageStart[dir] = first; this._pageCache[dir] = last;
        this._verified[dir] = images.map(value => this.officialImagePath(value)); this._verifiedAt[dir] = Date.now();
        this.persistVerified();
        return images;
    };

    proto.verifyAllPages = async function (dir, ext, total) {
        const epoch = this._directoryEpoch[dir] || 0, start = this._pageStart[dir] || 1, urls = [];
        for (let page = start; page <= total; page += 6) {
            const pages = [];
            for (let n = page; n < page + 6 && n <= total; n++) pages.push(n);
            const batch = await Promise.all(pages.map(n => this.resolvePageUrl(dir, ext, n)));
            if ((this._directoryEpoch[dir] || 0) !== epoch) return false;
            if (batch.some(value => !value)) return false;
            urls.push(...batch);
        }
        if (!urls.length) return false;
        this._verified[dir] = urls.map(value => this.officialImagePath(value)); this._verifiedAt[dir] = Date.now(); this.persistVerified(); return true;
    };
    proto.scheduleVerify = function (dir, ext, total) {
        if (this._verifyFlights[dir]) return;
        const pending = this.verifyAllPages(dir, ext, total).catch(() => false).finally(() => { if (this._verifyFlights[dir] === pending) delete this._verifyFlights[dir]; });
        this._verifyFlights[dir] = pending;
    };

    proto.officialPics = async function (chapterId) {
        chapterId = String(chapterId || "");
        if (!/^\d{1,20}$/.test(chapterId)) return null;
        const credential = this.officialToken();
        this.updateOfficialCredential(credential);
        if (!credential) { this._officialFailure[chapterId] = "此章节需要官方图片清单，请先登录栗子漫画账号。"; return null; }
        if (validArray(this._officialCache[chapterId]) && Date.now() - (this._officialAt[chapterId] || 0) < ttl) return this.officialImageUrls(this._officialCache[chapterId]);
        if (this._officialFlights[chapterId]) return this._officialFlights[chapterId];
        const epoch = this._officialEpoch[chapterId] || 0;
        const pending = (async () => {
            let response;
            try { response = await Network.sendRequest("GET", Lizimh.accountOrigin + Lizimh.signedPath("/app/api/chapter/v3/" + chapterId),
                Lizimh.apiHeaders({authorization: credential}), null, {maskHeadersInLog: ["authorization", "Authorization"]}); }
            catch (_) {}
            if ((this._officialEpoch[chapterId] || 0) !== epoch || this._officialCredential !== credential) throw new Error("栗子：凭证或阅读缓存已变化，请重新打开章节。");
            if (!response) { this._officialFailure[chapterId] = "官方图片清单连接失败，请稍后重试。"; return null; }
            if (response.status === 401 || response.status === 403) { this._officialFailure[chapterId] = "官方图片清单 HTTP " + response.status + "：请重新登录，并在官方 App 确认账号可阅读该章。"; return null; }
            let payload; try { payload = JSON.parse(response.body); } catch (_) {}
            const pics = payload && payload.data && payload.data.pics;
            if (response.status !== 200 || !validArray(pics)) { this._officialFailure[chapterId] = "官方接口未返回有效的完整图片清单（HTTP " + response.status + "）。"; return null; }
            this._officialCache[chapterId] = pics.map(value => this.officialImagePath(value)); this._officialAt[chapterId] = Date.now();
            delete this._officialFailure[chapterId]; return this.officialImageUrls(pics);
        })();
        this._officialFlights[chapterId] = pending;
        try { return await pending; } finally { if (this._officialFlights[chapterId] === pending) delete this._officialFlights[chapterId]; }
    };

    proto.repairedChapter = async function (comicId, epId) {
        comicId = String(comicId); epId = String(epId);
        const flightKey = JSON.stringify([comicId, epId]);
        if (this._readerFlights[flightKey]) return this._readerFlights[flightKey];
        const epoch = this._catalogEpoch[comicId] || 0;
        const pending = (async () => {
            let refreshed = false;
            if (!this._epMap[comicId]) { await this.comic.loadInfo(comicId); refreshed = true; }
            let chapterId = this.resolveEp(comicId, epId);
            let cover = (this._coverById[comicId] || {})[chapterId];
            if (!cover && !refreshed) { await this.comic.loadInfo(comicId); refreshed = true; chapterId = this.resolveEp(comicId, epId); cover = (this._coverById[comicId] || {})[chapterId]; }
            const official = await this.officialPics(chapterId);
            if ((this._catalogEpoch[comicId] || 0) !== epoch) throw new Error("栗子：阅读缓存已清理，请重新打开章节。");
            if (official) return { images: official };
            if (!cover) throw new Error("栗子：刷新后仍没有取得该章自身的图片路径，请稍后重试；未使用其他章节图片替代。");
            const path = this.officialImagePath(cover);
            const match = path.match(/^(\/(?!\/)[^?#]*)\/(\d+)\.([A-Za-z0-9]+)$/);
            if (!match) throw new Error("栗子：该章使用新版图片文件名，无法从一张封面确定整章页数和顺序。" + (this._officialFailure[chapterId] || "请稍后刷新官方图片清单。"));
            const images = await this.probePages(match[1], match[3], Number(this.loadSetting("maxPages") || 300));
            if ((this._catalogEpoch[comicId] || 0) !== epoch) throw new Error("栗子：阅读缓存已清理，请重新打开章节。");
            const line = this.currentLine();
            for (const url of images) { this._imgLine[url] = line; this._imgPath[url] = this.officialImagePath(url); }
            if (this.loadSetting("prefetchNextV3") === "on") this.warmNext(comicId, epId).catch(() => {});
            return { images };
        })();
        this._readerFlights[flightKey] = pending;
        try { return await pending; } finally { if (this._readerFlights[flightKey] === pending) delete this._readerFlights[flightKey]; }
    };

    proto.warmNext = async function (comicId, epId) {
        if (this.loadSetting("prefetchNextV3") !== "on") return;
        const generation = this._prefetchGeneration, order = this._orderCache[String(comicId)] || [];
        const position = order.indexOf(String(epId)), next = order[position + 1];
        if (position < 0 || !next) return;
        const cover = (this._coverCache[String(comicId)] || {})[next];
        const match = this.officialImagePath(cover).match(/^(\/(?!\/)[^?#]*)\/(\d+)\.([A-Za-z0-9]+)$/);
        if (!match || generation !== this._prefetchGeneration || this._requestActive > 0) return;
        // Never make an account/official chapter request just to prefetch.
        await this.probePages(match[1], match[3], Number(this.loadSetting("maxPages") || 300));
    };

    proto.speedTest = async function () {
        let sample;
        try {
            const data = await Lizimh.getJson("/app/api/v2/detail/57229");
            sample = data && Array.isArray(data.chapters) && data.chapters.find(row => typeof row.cover === "string" && row.cover);
        } catch (_) {}
        if (!sample) { console.log("[lizimh] 未取得测速图片，保留当前线路。"); return; }
        const measured = await Promise.all(Lizimh.lines.map(async (line, index) => {
            const start = Date.now();
            try { const ok = await this.imageState(this.lineAbs(sample.cover, index)); return { index, time: ok ? Date.now() - start : 999999 }; }
            catch (_) { return { index, time: 999999 }; }
        }));
        const good = measured.filter(item => item.time < 999999).sort((a, b) => a.time - b.time);
        if (!good.length) { console.log("[lizimh] 测速图片未成功，保留线路并在阅读时显示具体错误。"); return; }
        this._lineOrder = good.map(item => item.index).concat(measured.filter(item => item.time >= 999999).map(item => item.index));
        console.log("[lizimh] 按同一张实际图片验证线路完成。");
    };
})();

// 2.33.30: validate actual bytes; separate probe/read cache keys; reject incompatible encrypted lines.
(() => {
    const proto = Lizimh.prototype;
    const previousInstall = proto.installRepair;
    const previousInit = proto.init;
    const previousPath = proto.officialImagePath;
    const previousAbs = proto.abs;
    const previousLine = proto.currentLine;
    const previousChapter = proto.repairedChapter;
    const mark = "#lz_image_23329";
    const clean = value => String(value || "").replace(/#lz_image_\d+$/, "");
    const origin = value => String(value || "").match(/^https?:\/\/[^/?#]+/i)?.[0] || "";
    const findHeader = (headers, name) => {
        for (const key of Object.keys(headers || {})) if (key.toLowerCase() === name) return String(headers[key]);
        return "";
    };
    const bytesOf = value => {
        if (value && typeof value.byteLength === "number" || Array.isArray(value)) return new Uint8Array(value);
        return new Uint8Array(0);
    };
    const isImage = bytes => {
        if (bytes.length < 12) return false;
        const ascii = (offset, text) => Array.from(text).every((char, index) => bytes[offset + index] === char.charCodeAt(0));
        return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 ||
            bytes[0] === 137 && ascii(1, "PNG\r\n\x1a\n") ||
            ascii(0, "RIFF") && ascii(8, "WEBP") ||
            ascii(0, "GIF87a") || ascii(0, "GIF89a") ||
            ascii(4, "ftyp") && (ascii(8, "avif") || ascii(8, "avis"));
    };
    const failure = (text, retryLine = false) => { const error = new Error("栗子：" + text); error.retryImageLine = retryLine; return error; };

    proto.officialImagePath = function (value) { return previousPath.call(this, clean(value)); };
    proto.abs = function (value) {
        const url = previousAbs.call(this, value);
        return url ? clean(url) + mark : "";
    };
    proto.currentLine = function () {
        const requested = previousLine.call(this);
        if (this._imageLineOverride !== undefined && !this._badImageOrigins?.has(origin(Lizimh.lines[this._imageLineOverride]?.url))) return this._imageLineOverride;
        if (this._plainImageOrigins?.size && !this._plainImageOrigins.has(origin(Lizimh.lines[requested]?.url))) {
            const verified = (this._lineOrder || Lizimh.lines.map((_, index) => index)).find(index => this._plainImageOrigins.has(origin(Lizimh.lines[index]?.url)) && !this._badImageOrigins?.has(origin(Lizimh.lines[index]?.url)));
            if (verified !== undefined) return verified;
        }
        if (!this._badImageOrigins?.has(origin(Lizimh.lines[requested]?.url))) return requested;
        const order = this._lineOrder || Lizimh.lines.map((_, index) => index);
        return order.find(index => !this._badImageOrigins.has(origin(Lizimh.lines[index]?.url))) ?? requested;
    };

    proto.fullImageResponse = function (data) {
        const bytes = bytesOf(data);
        if (bytes.length <= 128 || !isImage(bytes)) throw failure("线路返回的数据不是可直接解码的完整图片，请重新加载或切换兼容线路。", true);
        return bytes;
    };
    proto.deliveryImageURL = function (key) {
        const plain = clean(key), path = this.officialImagePath(plain);
        return path.startsWith("/") && !path.startsWith("//") ? this.lineAbs(path) : plain;
    };
    proto.imageLoadingConfig = function (key) {
        const path = this.officialImagePath(key), tried = new Set();
        const build = url => ({ url: clean(url), headers: { "User-Agent": "Mozilla/5.0", "cache-time": "no" },
            onResponse: data => this.fullImageResponse(data),
            onLoadFailed: () => {
                if (!path.startsWith("/") || path.startsWith("//")) return undefined;
                for (const index of this._lineOrder || Lizimh.lines.map((_, i) => i)) {
                    const url = this.lineAbs(path, index), host = origin(url);
                    if (tried.has(host) || this._badImageOrigins.has(host)) continue;
                    tried.add(host); return build(url);
                }
                return undefined;
            } });
        const url = this.deliveryImageURL(key); tried.add(origin(url)); return build(url);
    };
    proto.installRepair = function () {
        previousInstall.call(this);
        this._badImageOrigins = new Set();
        this._plainImageOrigins = new Set();
        this._imageLineOverride = undefined;
        const load = this.comic.loadEp;
        this.comic.loadEp = async (comicId, epId) => {
            if (this._imageReady) await this._imageReady;
            const result = await load(comicId, epId);
            return Object.assign({}, result, { images: result.images.map(url => clean(url) + mark) });
        };
        // Thumbnail hooks are synchronous in Venera 1.6.3.
        this.comic.onThumbnailLoad = key => this.imageLoadingConfig(key);
        this.comic.onImageLoad = key => this.imageLoadingConfig(key);
    };
    proto.init = async function () {
        const pending = (async () => {
            await previousInit.call(this);
            if (this.loadSetting("imageLine") !== "auto") await this.speedTest();
        })();
        this._imageReady = pending;
        try { await pending; } finally { if (this._imageReady === pending) this._imageReady = null; }
    };

    proto.requestImage = function (rawURL) {
        const url = clean(rawURL) + (String(rawURL).includes("?") ? "&" : "?") + "lz_probe=23329";
        const headers = { "User-Agent": "Mozilla/5.0", "Range": "bytes=0-31", "cache-time": "no" };
        return new Promise((resolve, reject) => {
            const entry = { url, resolve, reject, expired: false };
            setTimeout(() => { entry.expired = true; reject(failure("图片连接超时，未返回不完整章节。", true)); }, 18000);
            this._requestQueue.push(entry); this.drainImageQueue(headers);
        });
    };
    proto.drainImageQueue = function (headers) {
        while (this._requestActive < 6 && this._requestQueue.length) {
            const entry = this._requestQueue.shift();
            if (entry.expired) continue;
            this._requestActive++;
            Promise.resolve().then(() => Network.fetchBytes("GET", entry.url, headers)).then(value => {
                if (!entry.expired) entry.resolve(value);
            }, error => { if (!entry.expired) entry.reject(error); }).finally(() => {
                entry.expired = true; this._requestActive--; this.drainImageQueue(headers);
            });
        }
    };
    proto.imageState = async function (url) {
        let response;
        for (let attempt = 0; attempt < 2; attempt++) {
            try { response = await this.requestImage(url); }
            catch (_) { throw failure("图片连接失败或超时，请稍后重试。", true); }
            if (response.status !== 429 && response.status !== 503) break;
            if (attempt === 0) await this.sleep(400);
        }
        const status = Number(response.status), headers = response.headers || {};
        if (status === 404 || status === 410) return false;
        if (status === 401 || status === 403) throw failure("图片线路拒绝访问（HTTP " + status + "），不能将其当成章节末尾。");
        if (status === 429) throw failure("图片线路请求过于频繁，请稍后重试（HTTP 429）。");
        if (status !== 200 && status !== 206) throw failure("图片线路 HTTP " + status + "，请重试或更换可用线路。", status >= 500);
        const bytes = bytesOf(response.body);
        if ((findHeader(headers, "x-image-enc-version") || findHeader(headers, "x-image-enc-seed")) && !isImage(bytes)) {
            this._badImageOrigins.add(origin(url));
            throw failure("当前线路返回加密图片，已排除这条不兼容线路。", true);
        }
        const range = findHeader(headers, "content-range").match(/^bytes\s+0-(\d+)\/(\d+)$/i);
        const size = status === 206 && range ? Number(range[2]) : Number(findHeader(headers, "content-length")) || bytes.length;
        if (size > 0 && size <= 128) return false;
        if (status === 206 && (!range || Number(range[1]) + 1 !== bytes.length) || !Number.isFinite(size) || size <= 128) throw failure("图片响应长度异常，请重新加载。", true);
        if (!isImage(bytes)) { this._badImageOrigins.add(origin(url)); throw failure("图片字节不符合常见图片格式，已排除不兼容线路。", true); }
        this._plainImageOrigins.add(origin(url));
        return true;
    };

    proto.repairedChapter = async function (comicId, epId) {
        const tried = new Set();
        for (let attempt = 0; attempt < Lizimh.lines.length; attempt++) {
            const current = this.currentLine(); tried.add(origin(Lizimh.lines[current]?.url));
            try { return await previousChapter.call(this, comicId, epId); }
            catch (error) {
                if (!error.retryImageLine) throw error;
                const order = this._lineOrder || Lizimh.lines.map((_, index) => index);
                const alternative = order.find(index => !tried.has(origin(Lizimh.lines[index]?.url)) && !this._badImageOrigins.has(origin(Lizimh.lines[index]?.url)));
                if (alternative === undefined) throw error;
                this._imageLineOverride = alternative;
            }
        }
        throw failure("当前没有可用的兼容图片线路，请稍后重试。");
    };
})();

// 2.33.30: bulk ArrayBuffer image bridge and bounded boundary discovery.
(() => {
    const proto = Lizimh.prototype;
    const previousInstall = proto.installRepair;
    const previousAbs = proto.abs;
    const clean = value => String(value || "").replace(/#lz_image_\d+$/, "");
    const marker = "#lz_image_23330";
    const ttl = 5 * 60 * 1000;
    const sourceRoot = "https://media.imgo.buzz"; // Previously verified plain-image fallback from public config.
    const actualBuffer = value => {
        if (Object.prototype.toString.call(value) === "[object ArrayBuffer]") return value;
        if (ArrayBuffer.isView(value)) return value.byteOffset === 0 && value.byteLength === value.buffer.byteLength ? value.buffer : value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength);
        if (Array.isArray(value)) return new Uint8Array(value).buffer;
        throw new Error("栗子：客户端没有传入图片字节。");
    };
    const imageSignature = bytes => bytes.length >= 12 && (
        bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 ||
        bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 ||
        bytes[0] === 82 && bytes[1] === 73 && bytes[8] === 87 && bytes[9] === 69 ||
        bytes[0] === 71 && bytes[1] === 73 && bytes[2] === 70 ||
        bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112 && bytes[8] === 97 && bytes[9] === 118);

    proto.abs = function (value) { const url = previousAbs.call(this, value); return url ? clean(url) + marker : ""; };
    proto.nativeRecord = function (field, value) {
        this._nativeV23330[field] = value;
        if (field === "cover" || field === "body" || field === "chapter" || field === "home") {
            try { this.saveData("nativeRegression23330", JSON.stringify(this._nativeV23330)); } catch (_) {}
        }
    };
    proto.fullImageResponse = function (data) {
        const buffer = actualBuffer(data), bytes = new Uint8Array(buffer);
        if (bytes.length <= 128 || !imageSignature(bytes)) throw new Error("栗子：收到非图片或截断内容，未写入图片缓存。");
        // The SDK contract is ArrayBuffer -> ArrayBuffer. Never return a typed-array object.
        return buffer;
    };
    // 新版 $jp$/Manual/* 章节在 media.imgo.buzz / i.imge.store 已 404，
    // 官方线路 img.xn--49sp21ev1t.com 返回 x-amz-meta-image-enc-* 加密字节；
    // configv2 的 new_app_cover_img_domain 指向 fmimg.lizimh.net/jp，实测该前缀
    // 对 /Manual/* 返回明文 WebP。封面 /cover/*.webp 在 media.imgo.buzz 已 404，
    // configv2 的 pic_domain 指向 x0.lizimh.net，实测可正常返回明文 WebP。
    const hostOf = url => String(url || "").match(/^https?:\/\/[^/]+/)?.[0] || "";
    const manualRoots = ["https://fmimg.lizimh.net/jp", "http://fmimg.lizimh.net/jp", sourceRoot];
    const coverRoots = ["https://x0.lizimh.net", sourceRoot];
    const plainRoots = [sourceRoot, "https://fmimg.lizimh.net/jp"];
    const deliveryRoots = path => path.startsWith("/Manual/") ? manualRoots : path.startsWith("/cover/") ? coverRoots : plainRoots;
    proto.deliveryImageURL = function (key) {
        const plain = clean(key), path = this.officialImagePath(plain);
        if (path.startsWith("/") && !path.startsWith("//")) return deliveryRoots(path)[0] + path;
        return plain;
    };
    const baseImageLoadingConfig = proto.imageLoadingConfig;
    proto.imageLoadingConfig = function (key) {
        const cfg = baseImageLoadingConfig.call(this, key);
        const path = this.officialImagePath(clean(key));
        if (!path.startsWith("/") || path.startsWith("//")) return cfg;
        const roots = deliveryRoots(path);
        const tried = new Set([hostOf(cfg.url)]);
        const build = url => ({
            url: clean(url), headers: cfg.headers,
            onResponse: cfg.onResponse,
            onLoadFailed: () => {
                for (const root of roots) {
                    const url = root + path, host = hostOf(url);
                    if (tried.has(host) || this._badImageOrigins.has(host)) continue;
                    tried.add(host);
                    return build(url);
                }
                return cfg.onLoadFailed?.();
            },
        });
        return build(roots[0] + path);
    };
    proto.installRepair = function () {
        previousInstall.call(this);
        this._boundaryV4 = {};
        this._boundaryFlights = {};
        this._nativeV23330 = { version: this.version, responseContract: "ArrayBuffer" };
        const config = this.imageLoadingConfig;
        const loading = (key, kind) => {
            const value = config.call(this, key);
            const response = value.onResponse;
            value.onResponse = data => {
                const started = Date.now(), buffer = response(data);
                if (!this._nativeV23330[kind]) this.nativeRecord(kind, { bytes: buffer.byteLength, inputType: Object.prototype.toString.call(data), outputType: Object.prototype.toString.call(buffer), callbackMs: Date.now() - started });
                return buffer;
            };
            return value;
        };
        this.comic.onThumbnailLoad = key => loading(key, "cover");
        this.comic.onImageLoad = key => loading(key, "body");
        const load = this.comic.loadEp;
        this.comic.loadEp = async (comicId, epId) => {
            const started = Date.now();
            const result = await load(comicId, epId);
            this.nativeRecord("chapter", { comicId: String(comicId), epId: String(epId), pages: result.images.length, loadMs: Date.now() - started });
            return Object.assign({}, result, { images: result.images.map(url => clean(url) + marker) });
        };
        this.explore[0].load = async () => {
            const started = Date.now();
            const data = await Lizimh.getJson("/app/api/home/data");
            if (this._configReady) await this._configReady;
            const groups = data && data.home_content_list;
            if (!Array.isArray(groups)) throw new Error("栗子：首页未取得有效分区，请刷新。");
            const parts = [];
            for (const group of groups) {
                if (!Array.isArray(group.comic_list) || !group.comic_list.length) continue;
                const seen = new Set(), comics = [];
                for (const row of group.comic_list) {
                    const id = String(row && row.id || "");
                    if (!id || seen.has(id)) continue;
                    seen.add(id); comics.push(this.parseComic(row, "chapter"));
                }
                if (comics.length) parts.push({ title: String(group.title || "首页推荐"), comics });
            }
            if (!parts.length) throw new Error("栗子：首页没有取得有效作品，请刷新。");
            this.nativeRecord("home", { groups: parts.length, comics: parts.reduce((sum, part) => sum + part.comics.length, 0), requests: 1, loadMs: Date.now() - started });
            return parts;
        };
    };

    proto.init = async function () {
        this._repairReady = true;
        // Slow/dead standby hosts must not block opening a comic.
        Lizimh.lines = [{ name: "兼容图片线路", url: sourceRoot }];
        this.loadPersistedPages(); this.loadPersistedVerified();
        const pending = (async () => {
            try {
                const data = await Lizimh.getJson("/app/api/configv2");
                const general = data.cfg_general || {}, generator = general.img_generator || {};
                let lines = Lizimh.parseGenerators(generator.code || "", generator.generators || []);
                lines = lines.filter((line, index, all) => /^https:\/\//.test(line.url) && !/cf-1\.imgio\.club/i.test(line.url) && all.findIndex(other => other.url === line.url) === index);
                if (lines.length) Lizimh.lines = lines;
                if (!Lizimh.lines.some(line => line.url === sourceRoot)) Lizimh.lines.unshift({ name: "兼容图片线路", url: sourceRoot });
                const tags = Array.isArray(general.category_tabs) && general.category_tabs.length ? general.category_tabs : Lizimh.fallbackTags;
                const classes = Array.isArray(data.cfg_comic_class) && data.cfg_comic_class.length ? data.cfg_comic_class.map(row => [row.name, row.id]) : Lizimh.fallbackClasses;
                this.category = { title: "栗子漫画", parts: [
                    { name: "推荐", type: "fixed", categories: ["热门排行"], categoryParams: ["rank"], itemType: "category" },
                    { name: "题材", type: "fixed", categories: tags, categoryParams: tags.map(tag => "tag:" + tag), itemType: "category" },
                    { name: "地区", type: "fixed", categories: classes.map(row => row[0]), categoryParams: classes.map(row => "class:" + row[1]), itemType: "category" },
                    { name: "状态", type: "fixed", categories: ["连载", "完结"], categoryParams: ["isend:0", "isend:1"], itemType: "category" }
                ] };
            } catch (_) { /* Use the known public-config fallback, never block on a speed test. */ }
            this._lineOrder = Lizimh.lines.map((_, index) => index);
            this._imageLineOverride = 0;
            this.settings.imageLine.options = [{ value: "auto", text: "自动选择兼容线路" }, ...Lizimh.lines.map((line, index) => ({ value: String(index), text: line.name }))];
        })();
        this._configReady = pending;
        try { await pending; } finally { if (this._configReady === pending) this._configReady = null; }
    };

    proto.probePages = async function (rawDir, ext, limit) {
        const dir = this.officialImagePath(rawDir);
        limit = Number(limit);
        if (!Number.isInteger(limit) || limit < 1 || limit > 600) throw new Error("栗子：页数上限设置无效。");
        const id = JSON.stringify([dir, ext, limit, this.currentLine()]);
        if (this._boundaryFlights[id]) return this._boundaryFlights[id];
        const epoch = this._directoryEpoch[dir] || 0;
        const pending = (async () => {
            const memo = new Map();
            const checkEpoch = () => { if ((this._directoryEpoch[dir] || 0) !== epoch) throw new Error("栗子：阅读缓存已清理，请重新打开章节。"); };
            const url = page => this.lineAbs(dir + "/" + page + "." + ext);
            const exists = page => {
                if (page < 1 || page > limit + 2) return Promise.resolve(false);
                if (!memo.has(page)) memo.set(page, this.imageState(url(page)).then(result => { checkEpoch(); return result; }));
                return memo.get(page);
            };
            const cached = this._boundaryV4[dir];
            let first = 0, last = 0;
            if (cached && cached.ext === ext && cached.last <= limit && Date.now() - cached.at < ttl) {
                const values = await Promise.all([exists(cached.first), exists(cached.last), exists(cached.last + 1), exists(cached.last + 2)]);
                if (values[0] && values[1] && !values[2] && !values[3]) { first = cached.first; last = cached.last; }
            }
            if (!first) {
                const heads = [1, 2, 3, 4, 5, 6].filter(page => page <= limit);
                let values = await Promise.all(heads.map(exists));
                first = heads.find((page, index) => values[index]) || 0;
                if (!first) {
                    const remaining = [7, 8, 9, 10].filter(page => page <= limit);
                    values = await Promise.all(remaining.map(exists));
                    first = remaining.find((page, index) => values[index]) || 0;
                }
                if (!first) throw new Error("栗子：未取得有效正文图片，请刷新目录或更换可用线路。");
                const grid = [];
                for (let page = 25; page < limit; page += 25) grid.push(page);
                if (!grid.includes(limit)) grid.push(limit);
                const states = await Promise.all(grid.map(exists));
                let lo = first, hi = limit + 1;
                for (let index = 0; index < grid.length; index++) if (states[index]) lo = Math.max(lo, grid[index]);
                for (let index = 0; index < grid.length; index++) if (grid[index] > lo && !states[index]) { hi = grid[index]; break; }
                if (lo === limit) {
                    const beyond = await Promise.all([exists(limit + 1), exists(limit + 2)]);
                    if (beyond.some(Boolean)) throw new Error("栗子：章节超过当前页数上限，请提高上限后重试；未返回半章。");
                    last = limit;
                } else {
                    while (hi - lo > 1) {
                        const middle = Math.floor((lo + hi) / 2);
                        if (await exists(middle)) lo = middle; else hi = middle;
                    }
                    // Validate a real tail and two absent following files. Errors never count as absence.
                    while (true) {
                        const values = await Promise.all([exists(lo + 1), exists(lo + 2)]);
                        if (!values[0] && !values[1]) break;
                        if (lo >= limit || lo + 1 > limit || values[1] && lo + 2 > limit) throw new Error("栗子：章节超过当前页数上限，请提高上限后重试；未返回半章。");
                        lo += values[1] ? 2 : 1;
                    }
                    last = lo;
                }
            }
            checkEpoch();
            this._boundaryV4[dir] = { first, last, ext, at: Date.now() };
            const images = [];
            for (let page = first; page <= last; page++) images.push(url(page));
            // Only a boundary has been checked. Individual full images are checked at download time.
            return images;
        })();
        this._boundaryFlights[id] = pending;
        try { return await pending; } finally { if (this._boundaryFlights[id] === pending) delete this._boundaryFlights[id]; }
    };
    const oldReset = proto.resetComicCache;
    proto.resetComicCache = function (id) {
        for (const value of Object.values(this._coverById[String(id)] || {})) delete this._boundaryV4[this.officialImagePath(value).replace(/\/[^/]+$/, "")];
        return oldReset.call(this, id);
    };
})();
