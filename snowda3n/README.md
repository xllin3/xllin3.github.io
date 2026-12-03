# Snowda3n · 残雪

纯静态网站：没有框架、不用构建，直接放到任何静态托管上就能用。

## 更新内容
所有内容都在 `songs.js`：
- **海报**：正方形图片放进 `posters/`，在对应歌曲填 `poster: 'posters/01.jpg'`
- **音频**：mp3 放进 `audio/`，填 `audio: 'audio/01.mp3'`
- **PV / MV**：填 B站 BV 号 `bvid: 'BV1xxxxxxx'`，弹窗里会嵌入播放器
- **主页链接**：`SITE.links` 里填 B站、网易云、邮箱

## 本地预览
在这个文件夹里运行 `python3 -m http.server`，打开 http://localhost:8000

## 上线（GitHub Pages）
1. 新建仓库（或放进已有的 `xllin3.github.io` 仓库的一个子文件夹，例如 `music/`）
2. 上传整个文件夹
3. 仓库 Settings → Pages → 选择分支，几分钟后即可访问
