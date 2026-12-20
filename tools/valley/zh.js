// Only translate fixed upstream labels, never player names, chat or saved data.
const zhKeys={
 'dock.coach.firstSeed':'点空菜地，再选小麦播种。',
 'dock.coach.harvestSeeding':'划过成熟的小麦收获，手里拿着种子也可以。',
 'dock.coach.grow':'继续播种和收获，升到 {level} 级还需 {n} 经验。',
 'dock.coach.ripeIn':'还有 {d} 成熟',
 'moments.coach.choose':'划过田地播种小麦，也可以先清理院里的杂草。',
 'moments.coach.swapFields':'先学种菜','moments.coach.swapAnimals':'先学养动物',
 'moments.coach.moreTip':'跳过、更换或隐藏引导','moments.coach.hide':'暂时隐藏引导',
 'moments.coach.end':'结束新手引导','moments.coach.endLead':'奶奶将停止引导。','moments.coach.endBody':'之后可以在农场设置里重新打开。',
 'market.barn.title':'仓库 · {used} / {cap}','market.ladder.title':'扩建仓库',
 'market.why.cap':'已达当前等级上限','market.why.locked':'尚未解锁','market.why.unlockAt':'{n} 级解锁',
 'market.why.moreCoins':'还差 {n} 金币','market.why.noCoins':'金币不够','market.why.noItems':'库存不足',
 'hud.level.tip':'农场 {level} 级','hud.level.tipNext':'农场 {level} 级 · 下一级解锁 {next}',
 'hud.level.unlockAt':'{name}（{level} 级）','hud.xp.unit':' 经验','toolbar.stroke':'{verb} {what}'
};
const zhLabels=new Map();
for(const line of `
Close|关闭
Close (Esc)|关闭
Cancel|取消
Cancel (Esc)|取消
Done|完成
OK|确定
Yes|是
No|否
Reload|重新加载
You|你
Your partner|另一半
Away|暂离
Continue|继续
Your name|昵称
Play|开始
Colour|颜色
Language|语言
Farm|农场
Farm level|农场等级
Farm XP|农场经验
Farmers|农夫
Goals|目标
Treasury|金库
The Barn (I)|仓库
View|查看
Together|两人一起
Activity|动态
Seeds|种子
Build|建造
Tools|工具
Farm menus|农场菜单
More|更多
Your look|我的装扮
Turn left|向左转
Turn right|向右转
Sound off|关闭声音
Sound on|开启声音
Market|集市
Barn|仓库
Orders|订单
Journal|日志
Farm book|农场手册
Farm Book|农场手册
Hand|手
Back on the farm|回到农场
Saving…|保存中…
Connecting…|连接中…
Reconnecting…|重新连接中…
Golden Hour|黄金时光
Spark|灵感
Empty plot|空菜地
Ready!|好了！
Ready|已完成
Wild weeds|杂草
Balloon Crate|气球宝箱
Water|浇水
Feed|喂食
Compost|堆肥
Sickle|镰刀
Basket|篮子
Fertilizer|肥料
New|新
More tools|更多工具
Planting|播种
Harvesting|收获
Watering|浇水
Tending|照料
Collecting|收集
Petting|抚摸
Fertilizing|施肥
Picking|采摘
Clearing|清除
Uprooting|拔除
Chopping|砍伐
Feeding|喂食
Bottle-feeding|喂奶
Pulling weeds|拔草
Plant|播种
Harvest|收获
Spread|撒播
Water everything|全部浇水
Golden Can|黄金水壶
Free · Place|免费摆放
Sell|出售
Move|移动
Upgrade|升级
Shop|商店
Pin|置顶
Unpin|取消置顶
Move back|移回
Sell…|出售…
Masterwork|杰作
Put it back|放回去
Plant here|在这里播种
Quick seeds|快捷播种
All seeds|全部种子
Where to get it|获得方法
Pets|宠物
New!|新！
Dismiss|关闭
A big purchase|大额购买
Buy it|购买
Buy|购买
Use anyway|继续使用
Pinned|已置顶
Are you sure?|确认吗？
Not now|暂时不用
Level up!|升级啦！
Show me|去看看
Got it|知道了
A new ribbon!|获得新奖章！
Quest complete!|任务完成！
Read it|阅读
Together!|一起完成！
Welcome back!|欢迎回来！
This week|本周
Fields|菜地
Barnyard|牧场
Welcome|欢迎
First steps|新手任务
Grandma Hazel|榛果奶奶
Let's go!|出发！
Name it|取名字
Guide choices|引导选项
Skip this step|跳过这一步
End the guide?|结束引导吗？
End the guide|结束引导
Keep the guide|继续引导
Settings|设置
Our farm|我们的农场
Farm name|农场名
Rename|改名
Your farmer|我的农夫
Change your look|更换装扮
Music|音乐
Music tracks|曲目
Sounds|声音
Day|白天
Night|夜晚
Rain|下雨
County Fair|农展会
Wave|挥手
Love|爱心
Laugh|大笑
Thumbs up|点赞
Come here!|来这里！
Cheer|加油
High five|击掌
Dance|跳舞
Ping|标记
Emotes|表情
Notes|留言
Acorns|橡果
acorns|橡果
coins|金币
Coins|金币
Hearts|爱心
Trees|树木
Animals|动物
Buildings|建筑
Decor|装饰
Land|土地
Acorn shop|橡果商店
Goods in the barn|仓库物品
Mabel's Orders|梅布尔的订单
Quests|任务
Quest|任务
Ribbons|奖章
Collections|收藏
Achievements|成就
Almanac|农事历
Weekly|每周
Daily|每日
Farmhouse|农舍
Furniture|家具
Storage|收纳
Fishing|钓鱼
Town|小镇
Town projects|小镇建设
Town Projects|小镇建设
River Barge|河运货船
Restoration|修复
Projects|工程
Friends|好友
Gifts|礼物
Friendly Duel|友谊赛
Nursery|育幼室
Breed|繁育
Breeding|繁育
Collect|收取
Collect all|全部收取
Make|制作
Recipes|配方
Recipe|配方
Queue|队列
Workshops|工坊
Produce|生产
Crops|作物
Products|产品
Rewards|奖励
Reward|奖励
Claim|领取
Claim all|全部领取
Deliver|交付
Send|发送
Back|返回
Next|下一步
Start|开始
Remove|移除
Store|收起
Rotate|旋转
Place|摆放
Finish|完成
Unlock|解锁
Locked|未解锁
Available|可使用
All|全部
Save|保存
Edit|编辑
Reset|重置
Help|帮助
Off|关闭
On|开启
Free|免费
Open|打开
Cancel order|取消订单
Empty|空
Full|已满
Skin|肤色
Hair|头发
Hat|帽子
Outfit|服装
Thanks|谢谢
Map|地图
Farming|耕种
Cooking|烹饪
Perks|专长
Skills|技能
Animal homes|动物住所
Next level|下一级
Spring|春季
Summer|夏季
Autumn|秋季
Winter|冬季
Tap an empty plot, then pick Wheat.|点空菜地，再选小麦播种。
Drag across the plots to plant Wheat.|划过多块菜地播种小麦。
Drag across the ripe Wheat: it flies to the Barn.|划过成熟的小麦，收进仓库。
Sell 10 Wheat at the Market Stand. Coins fly to the treasury.|在集市卖出 10 份小麦，赚取金币。
Not ready yet.|还没准备好。
Already done.|已完成。
`.trim().split('\n')){
 const [en,zh]=line.split('|');zhLabels.set(en.toLowerCase(),zh);
}
function zhValue(k,v){
 if(zhKeys[k])return zhKeys[k];
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([key,value])=>[key,zhValue('',value)]));
 if(typeof v!=='string')return v;
 return zhLabels.get(v.toLowerCase())??valleyText(v).replace(/^Level (\{\w+\})$/,'$1 级').replace(/^Unlocks at level (\{\w+\})$/,'$1 级解锁').replace(/\{n\} coins/g,'{n} 金币');
}
Object.assign(zhKeys,{
 'shell.boot.waking':'正在唤醒山谷…','shell.boot.open':'正在开门…','shell.boot.retry':'正在重新连接…','shell.boot.asleep':'还没连上，正在重试…',
 'common.in':'还需 {d}','dock.seed.in':'{d} 成熟','toolbar.seed.inBarn':'库存 {n}',
 'toolbar.seed.tip':'{name} · 每块地 {seed} 金币 · {d} 成熟 · 收获 {yield} × {sell} 金币 · {xp} 经验',
 'toolbar.seed.tipStock':'{name} · 每块地 {seed} 金币 · {d} 成熟 · 收获 {yield} × {sell} 金币 · {xp} 经验 · 库存 {stock}',
 'toolbar.build.shopLabel':'去集市选购建筑和装饰','toolbar.build.tip':'{thing} · 免费。选中后点空地摆放。',
 'market.barn.status.ok':'仓库空间充足。','market.barn.status.near':'仓库快满了，可以卖出物品或扩建仓库。',
 'market.barn.status.overflow':'多出来的东西放到门口的箱子里了。','market.barn.status.full':'仓库已满，腾出空间后再收取。',
 'market.barn.filter':'筛选','market.barn.noneOfKind':'仓库里还没有{kind}','market.barn.empty':'仓库还是空的，去地里收点东西吧！',
 'game.fish.wait.moment':'稍等片刻','game.fish.wait.m':'还需 {m} 分钟','game.fish.wait.hm':'还需 {h} 小时 {m} 分钟','game.fish.wait.h':'还需 {h} 小时',
 'game.fish.pressTouch':'点击提竿！','hud.crate.tap':'点开看看，有金币、经验和惊喜！'
});
