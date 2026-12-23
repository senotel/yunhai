"""Context rules for single characters with several readings. Returns None when there is no rule."""
NUM = set('一二两三四五六七八九十几多各每这那哪某半') | {'很多', '许多', '多少', '另', '另一', '这几', '好几', '无数', '十几', '几百', '几十', '两百', '上百', '几千', '一百', '五百', '三百', '这', '那'}
END = set('。，！？；：、”）…') | {''}
ALWAYS = {'挣': 'zhèng', '切': 'qiē', '炸': 'zhá', '弹': 'tán', '待': 'dāi', '数': 'shǔ', '教': 'jiāo', '觉': 'jiào', '累': 'lèi', '重': 'zhòng', '落': 'luò', '折': 'zhé'}
REDUP = set('听听 坐坐 尝尝 想想 拍拍 聊聊 见见 讲讲 试试 走走 问问 陪陪 改改 挥挥 看看 说说 谈谈 逛逛 猜猜 读读 写写 找找 谢谢 等等 散散步 点点头 摇摇头 笑笑 学学 练练 查查 帮帮 歇歇 休休'.split())

def rule(toks, i):
    t = toks[i]; a = toks[i - 1] if i else ''; b = toks[i + 1] if i + 1 < len(toks) else ''
    c = toks[i + 2] if i + 2 < len(toks) else ''
    if t in ALWAYS: return ALWAYS[t]
    if t == '了' : return 'liǎo' if a == '不' else 'le'
    if t == '只': return 'zhī' if a in NUM else 'zhǐ'
    if t == '种': return 'zhǒng' if a in NUM and b != '些' else 'zhòng'
    if t == '系': return 'jì' if b in ('好', '安全带', '了', '上', '着', '围裙', '领带') else 'xì'
    if t == '为':
        k = i
        while k and toks[k - 1] not in ('，', '。', '！', '？'): k -= 1
        return 'wéi' if '以' in toks[k:i] or a in ('提升', '评', '选', '变', '改') or '所' in toks[i:i + 4] else 'wèi'
    if t == '得':
        if b == '了' or b in ('高分', '第一', '奖') or (a == '他' and b == '的'): return 'dé'
        return 'děi' if a in ('', '，', '。', '“', '也', '都', '总', '那', '你', '我', '他', '她', '我们', '咱们', '你们', '他们', '一定', '早晚', '周末', '屏幕', '还', '就', '必须', '可') else 'de'
    if t == '地': return 'dì' if a in ('', '，', '。', '“', '一', '下', '和', '把', '擦', '的', '扫') or b in ('里', '都', '上') else 'de'
    if t == '长': return 'zhǎng' if b in ('得', '大', '什么', '满', '在', '出', '成', '出来', '着', '高', '个') and a not in ('太', '最', '很') else 'cháng'
    if t == '假': return 'jià' if a in ('天', '的') and b != '话' or a in ('请', '放', '休', '产', '年') or b in ('，', '。') and a in ('个', '次', '周') else 'jiǎ'
    if t == '倒': return 'dǎo' if a in ('碰', '摔', '滑', '撞', '吹', '推', '都', '桌子', '晕', '累', '病', '跌', '软', '，') and b not in ('茶', '水', '了一', '上', '得') and not (b == '了' and c in ('一', '两', '杯', '三', '几')) and a != '，' or (b == '在' and c in ('地上', '床上', '地', '路边', '了', '沙发')) or a == '，' and b == '了' and c in ('下去', '下来') else 'dào'
    if t == '还': return 'huán' if b in ('给', '。', '钱', '书', '了') and a not in ('你',) or b in ('清',) else 'hái'
    if t == '空': return 'kòng' if b in ('吗', '位', '的时候', '，', '。') or a in ('有', '没', '没有', '抽') else 'kōng'
    if t == '干': return 'gàn' if b in ('了', '什么', '才', '活', '活儿', '完', '得', '不', '起来') and a not in ('擦', '晒', '吹', '烘') else 'gān'
    if t == '量': return 'liáng' if b in ('一下', '过', '体温', '了', '一', '好') else 'liàng'
    if t == '调': return 'diào' if b in ('到', '去', '走', '往') else 'tiáo'
    if t == '扇': return 'shān' if b in ('扇子', '了', '着') else 'shàn'
    if t == '背': return 'bēi' if b in ('下', '着', '起', '上') and a not in ('的', '把') else 'bèi'
    if t == '处': return 'chǔ' if b in ('得', '不', '了') else 'chù'
    if t == '行': return 'háng' if a in ('一', '两', '几', '这', '每') else 'xíng'
    return None

def tidy(t, p):
    if t in REDUP and len(t) == 2 and len(p) % 2 == 0:
        import unicodedata as u
        h = len(p) // 2
        return p[:h] + ''.join(ch for ch in u.normalize('NFD', p[h:]) if u.category(ch) != 'Mn' or ch == '\u0308')
    if t.endswith('儿') and p.endswith('ér') and t not in ('女儿', '婴儿', '儿'): return p[:-2] + 'r'
    return p
