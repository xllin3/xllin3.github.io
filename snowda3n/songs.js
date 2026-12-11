// ─────────────────────────────────────────────
// Snowda3n 网站内容配置：改这个文件就能更新网站
// ─────────────────────────────────────────────
//
// 每首歌可以填：
//   poster   海报图片路径（正方形，建议 1200×1200），例如 'posters/01.jpg'
//            留空 '' 就显示默认的线条占位图
//   audio    音频路径，例如 'audio/01.mp3'，留空则播放按钮提示“音频待上传”
//   bvid     B站视频 BV 号，例如 'BV1xx411c7mD'。填了就会在弹窗里嵌入播放器
//   bilibili / netease  这首歌的单独链接（可选），留空就用下面 SITE.links 的主页
//   kind     'PV' / 'MV' 表示有影像；'COVER' 表示只有封面
//   lyrics   歌词，写在两个反引号 `` 之间，可以换行。两种写法都行：
//            普通文本：每行一句，空一行表示分段
//            带时间轴（LRC，网易云可导出）：[00:12.30]第一句歌词
//            带时间轴时，播放这首歌会自动滚动并高亮当前句，点某一句可跳到那里
//
//   series   属于哪个系列，对应下面 SERIES 里的 id
//   short    系列列表里显示的简短信息，例如 '古风 · Am'
//   film     影像区的一句描述（只对 PV / MV 生效），例如 '塔罗、占星与量子'
//
// 歌曲顺序就是播放器转盘上的顺序；系列列表按 series 分组。增删歌曲直接增删条目即可。

window.SITE = {
  name: 'Snowda3n',
  tagline: '残雪 · original songs & code-made films',
  links: {
    bilibili: '',   // 你的 B站主页链接
    netease: '',    // 你的网易云音乐人主页链接
    email: ''       // 例如 'mailto:you@example.com'
  },
  // 配色：Chrome × Dawn（定稿）。其他备选见文件底部。
  palette: {
    bg: '#F0F1F3', b1: '#F3D3DE', b2: '#CFDDF3', b3: '#D6DBE3', b4: '#FFFFFF',
    ink: '#17181C', accent: '#6D5BD0'
  }
};

// 系列（网页上从上到下的顺序）。新增系列：在这里加一条，再给歌曲填对应的 series
window.SERIES = [
  { id: 'original', name: '原创曲', en: 'Originals' },
  { id: 'cover', name: '翻唱', en: 'Covers' },
  { id: 'ost', name: 'OST / 同人', en: 'OST & Fan Works' }
];

window.SONGS = [
  {
    no: '01', short: 'C · 94 BPM', title: '水星刑克', kind: 'PV', series: 'original', film: '塔罗、占星与量子 · 定稿',
    credits: '词 町尔 · 曲 / 和声 残雪', meta: 'C 大调 · 94 BPM · PV 定稿',
    poster: '', audio: '', bvid: '', bilibili: '', netease: '',
    lyrics: ``,
    art: 'linear-gradient(180deg, #ECEEF1 0%, #CDD2DA 100%)', motif: 'sphere'
  },
  {
    no: '02', short: 'MV 制作中', title: '浓缩蓝鲸', kind: 'MV', series: 'cover', film: '深蓝 · 制作中',
    credits: '原唱 裘德 · 词 万一 · 曲 裘德 · 翻唱 残雪', meta: 'MV 制作中',
    poster: '', audio: '', bvid: '', bilibili: '', netease: '',
    lyrics: ``,
    art: 'linear-gradient(180deg, #DDE6F1 0%, #A3B8D4 100%)', motif: 'horizon'
  },
  {
    no: '03', short: 'City Pop', title: '扫地机器人', kind: 'COVER', series: 'original',
    credits: '词曲 残雪', meta: 'City Pop',
    poster: '', audio: '', bvid: '', bilibili: '', netease: '',
    lyrics: ``,
    art: 'linear-gradient(160deg, #F1E9DF 0%, #E0D2C3 100%)', motif: 'circle'
  },
  {
    no: '04', short: '古风 · Am', title: '聊斋', kind: 'COVER', series: 'original',
    credits: '词曲 残雪', meta: '古风 · A 小调 · 男女声合唱',
    poster: '', audio: '', bvid: '', bilibili: '', netease: '',
    lyrics: ``,
    art: 'linear-gradient(180deg, #EFEBE6 0%, #DAD3CA 100%)', motif: 'ink'
  },
  {
    no: '05', short: '古风 · C♯m', title: '听雨', kind: 'COVER', series: 'original',
    credits: '词曲 残雪', meta: '古风 · 升 C 小调',
    poster: '', audio: '', bvid: '', bilibili: '', netease: '',
    lyrics: ``,
    art: 'repeating-linear-gradient(90deg, rgba(40,60,60,0.07) 0 1px, transparent 1px 9px), linear-gradient(180deg, #E4EBE8 0%, #C9D7D2 100%)', motif: 'none'
  },
  {
    no: '06', short: '古风 · 《九义人》', title: '如兰', kind: 'COVER', series: 'ost',
    credits: '词曲 残雪', meta: '古风 · 《九义人》',
    poster: '', audio: '', bvid: '', bilibili: '', netease: '',
    lyrics: ``,
    art: 'linear-gradient(180deg, #E8EFE8 0%, #D0DDD2 100%)', motif: 'leaf'
  },
  {
    no: '07', short: '原创', title: '月宫姨妈歌', kind: 'COVER', series: 'original',
    credits: '词曲 残雪', meta: '原创',
    poster: '', audio: '', bvid: '', bilibili: '', netease: '',
    lyrics: ``,
    art: 'linear-gradient(180deg, #EEEAF4 0%, #D5CFE5 100%)', motif: 'crescent'
  },
  {
    no: '08', short: '民谣', title: '如今我正变成我自己的树', kind: 'COVER', series: 'original',
    credits: '词曲 残雪', meta: '民谣 · Becoming My Own Tree',
    poster: '', audio: '', bvid: '', bilibili: '', netease: '',
    lyrics: ``,
    art: 'linear-gradient(180deg, #EDEEE6 0%, #D6D9C8 100%)', motif: 'tree'
  }
];

// 备选配色（把上面 palette 换成其中一个即可）
// chrome:  { bg:'#F0F1F3', b1:'#D6DBE3', b2:'#E4DDF0', b3:'#CFE2E8', b4:'#FFFFFF', ink:'#17181C', accent:'#6D5BD0' }
// dawn:    { bg:'#F3F0F5', b1:'#F7C7D6', b2:'#C7DDF7', b3:'#D3F0E2', b4:'#F7EBB8', ink:'#1C1B22', accent:'#5B4BE0' }
// frost:   { bg:'#F5F8FA', b1:'#A9C4EE', b2:'#A8DCD5', b3:'#FFFFFF', b4:'#F0D28C', ink:'#18305C', accent:'#B8862A' }
