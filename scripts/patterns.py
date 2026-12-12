"""Infer candidate cloze frames from recurring Mandarin word sequences. Run after context-bank.py."""
import json
from collections import defaultdict
from jieba import posseg
groups=defaultdict(list)
markers={
 'Time before a predicate':'今天 明天 昨天 现在 以前 以后 最近 刚才 早上 晚上 下午 上午 每天 有时候 后来 从来 一直 经常 已经 马上 总是 常常 偶尔 刚 终于 突然 立刻 首先 然后 再次 有时 通常 永远 每次 每年',
 'Question form':'谁 什么 哪儿 哪里 什么时候 怎么 为什么 怎么样 几 多少 哪 多久 多远 多大 如何 为何 吗 呢',
 'Negation':'不 没 没有 别 不要 不会 不能 不是 不用 不想 从不 不必 不再 无法 从未 不得不 不应该',
 'Intention or possibility':'能 会 可以 想 要 应该 必须 愿意 可能 需要 打算 希望 决定 准备 能够 应当 肯 想要 敢',
 'Degree or focus':'很 太 真 非常 更 最 特别 有点 比较 十分 这么 那么 多么 只 也 都 还 又 再 才 就 一定 几乎 甚至 还是 只是 很少 一起 真的 实在 大概 似乎 也许 至少 完全 仍然 依然',
 'Joining phrases':'因为 所以 虽然 但是 如果 就是 不过 还是 或者 和 跟 以及 而且 只要 可是 然而 既然 直到 无论 除非 即使 因此 于是 而 由于 为了 另外 其实 尽管 否则',
 'Relation or direction':'把 被 让 对 给 向 从 比 到 往 离 在 替 为 关于 通过 按照 除了 对于 跟 用 去 来',
 'Particles in context':'的 地 得 了 过 着 吗 呢 吧 啊',
 'Quantities and reference':'一个 两个 一只 一位 一本 一件 一杯 一条 一张 一次 一辆 一份 一种 这个 那个 这些 那些 每个 一些 这次 一天 一年 一下 一点儿',
 'Result or direction':'听到 听见 听懂 看见 看到 找到 得到 做到 想到 学会 起来 出来 进去 出去 回去 回来 下来 上来 过去 过来 走进 认出 想起 变成 收到 遇到 感到 拿到 看起来',
 'Existence or identity':'是 有 在 叫 成为 属于 像'
}
rules={w:k for k,line in markers.items() for w in line.split()}
labels=dict(n='noun',v='verb',r='pronoun',a='adjective',d='adverb',m='number',q='measure',t='time',p='preposition')
for i,(zh,*_) in enumerate(row for n in range(5) for row in json.load(open(f'resources/course/pairs-{n}.json'))):
 parts=list(posseg.cut(zh))
 for j,(w,tag) in enumerate(parts):
  if w not in rules or zh.count(w)!=1:continue
  left=labels.get(parts[j-1].flag[0]) if j else None
  right=labels.get(parts[j+1].flag[0]) if j+1<len(parts) else None
  if not (left or right):continue
  if rules[w]=='Time before a predicate' and right not in ['verb','adverb','adjective']:continue
  key=(w,rules[w]+' · '+' + '.join(x for x in (left,w,right) if x))
  groups[key].append(i)
frames=sorted(([w,l,ids] for (w,l),ids in groups.items() if len(ids)>=4),key=lambda a:-len(a[2]))
print(len(frames),len(set(i for _,_,ids in frames for i in ids)))
json.dump(frames,open('resources/course/frames.json','w'),ensure_ascii=False,separators=(',',':'))
