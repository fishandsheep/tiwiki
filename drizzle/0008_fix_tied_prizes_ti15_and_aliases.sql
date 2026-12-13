-- 1. Backfill tied placement prizes lost to Liquipedia rowspan rows across completed tournaments.
UPDATE placements
SET prize_usd = (
  SELECT MAX(sibling.prize_usd)
  FROM placements AS sibling
  WHERE sibling.tournament_id = placements.tournament_id
    AND sibling.rank = placements.rank
)
WHERE prize_usd = 0
  AND EXISTS (
    SELECT 1
    FROM tournaments
    WHERE tournaments.id = placements.tournament_id
      AND tournaments.status = 'completed'
  )
  AND EXISTS (
    SELECT 1
    FROM placements AS sibling
    WHERE sibling.tournament_id = placements.tournament_id
      AND sibling.rank = placements.rank
      AND sibling.prize_usd > 0
  );

-- 2. Normalize remaining untranslated English roster roles.
UPDATE rosters
SET role = '主教练'
WHERE lower(trim(coalesce(role, ''))) = 'head coach';

-- 3. Update curated TI15 Chinese summary now that TI15 (Shanghai 2026) is completed.
UPDATE tournaments
SET
  summary_zh = 'Ti15 于 2026 年 8 月在中国上海东方体育中心举行，Team Spirit 在决赛击败 TEAM VISION 夺冠，成为首支三夺 Ti 冠军的战队；赛事总奖金池约 344 万美元。',
  china_summary = '本届上海主场共有四支中国战队参赛，Vici Gaming、Team Resilience 与 LGD Gaming 并列 9–13 名，Xtreme Gaming 位列 14–15 名，无缘八强。'
WHERE id = 'ti15'
  AND status = 'completed'
  AND (
    summary_zh LIKE '%最终排名待定%'
    OR trim(coalesce(summary_zh, '')) = ''
  );

-- 4. Curated Chinese Dota 2 community aliases for teams (non-destructive, preserves canonical IDs).
INSERT OR IGNORE INTO team_aliases (alias, team_id, source) VALUES
  ('老干爹', 'lgd-gaming', 'curated-zh-community'),
  ('LGD', 'lgd-gaming', 'curated-zh-community'),
  ('巴黎圣日耳曼LGD', 'psglgd', 'curated-zh-community'),
  ('大巴黎', 'psglgd', 'curated-zh-community'),
  ('巴黎LGD', 'psglgd', 'curated-zh-community'),
  ('护国神翼', 'wings', 'curated-zh-community'),
  ('翅膀', 'wings', 'curated-zh-community'),
  ('雪碧', 'team-spirit', 'curated-zh-community'),
  ('Spirit', 'team-spirit', 'curated-zh-community'),
  ('液体', 'liquid', 'curated-zh-community'),
  ('Liquid', 'liquid', 'curated-zh-community'),
  ('秘密', 'secret', 'curated-zh-community'),
  ('Secret', 'secret', 'curated-zh-community'),
  ('茶队', 'team-aster', 'curated-zh-community'),
  ('星辰', 'team-aster', 'curated-zh-community'),
  ('Aster', 'team-aster', 'curated-zh-community'),
  ('猎鹰', 'team-falcons', 'curated-zh-community'),
  ('Falcons', 'team-falcons', 'curated-zh-community'),
  ('雪原', 'tundra-esports', 'curated-zh-community'),
  ('Tundra', 'tundra-esports', 'curated-zh-community'),
  ('GG', 'gaimin-gladiators', 'curated-zh-community'),
  ('角斗士', 'gaimin-gladiators', 'curated-zh-community'),
  ('XG', 'xtreme-gaming', 'curated-zh-community'),
  ('极光', 'xtreme-gaming', 'curated-zh-community'),
  ('VG', 'vici-gaming', 'curated-zh-community'),
  ('iG', 'ig', 'curated-zh-community'),
  ('IG', 'ig', 'curated-zh-community'),
  ('新能源', 'newbee', 'curated-zh-community'),
  ('牛逼', 'newbee', 'curated-zh-community'),
  ('小象', 'elephant', 'curated-zh-community'),
  ('AR', 'azure-ray', 'curated-zh-community'),
  ('天狼星', 'azure-ray', 'curated-zh-community'),
  ('DK', 'team-dk', 'curated-zh-community'),
  ('银河战舰', 'team-dk', 'curated-zh-community'),
  ('同福', 'tongfu', 'curated-zh-community'),
  ('LGD.FY', 'lgd-forever-young', 'curated-zh-community'),
  ('LFY', 'lgd-forever-young', 'curated-zh-community'),
  ('皇族', 'royal-never-give-up', 'curated-zh-community'),
  ('RNG', 'royal-never-give-up', 'curated-zh-community'),
  ('邪恶天才', 'eg', 'curated-zh-community'),
  ('EG', 'eg', 'curated-zh-community'),
  ('邪教', 'navi', 'curated-zh-community'),
  ('NaVi', 'navi', 'curated-zh-community'),
  ('A队', 'alliance', 'curated-zh-community'),
  ('VP', 'vp', 'curated-zh-community'),
  ('毛熊', 'vp', 'curated-zh-community'),
  ('黑马', 'nigma-galaxy', 'curated-zh-community'),
  ('Nigma', 'nigma-galaxy', 'curated-zh-community'),
  ('BB', 'betboom-team', 'curated-zh-community'),
  ('战车', 'team-tidebound', 'curated-zh-community'),
  ('Tidebound', 'team-tidebound', 'curated-zh-community'),
  ('YB', 'yakutou-brothers', 'curated-zh-community');

-- 5. Curated Chinese Dota 2 community aliases for iconic players.
INSERT OR IGNORE INTO player_aliases (alias, player_id, source) VALUES
  ('王淳煜', 'ame', 'curated-zh-community'),
  ('萧瑟', 'ame', 'curated-zh-community'),
  ('雨神', 'yatoro', 'curated-zh-community'),
  ('Raddan', 'yatoro', 'curated-zh-community'),
  ('崩溃哥', 'collapse', 'curated-zh-community'),
  ('大爹', 'n0tail', 'curated-zh-community'),
  ('拳酱', 'puppey', 'curated-zh-community'),
  ('上帝', 'ana', 'curated-zh-community'),
  ('托普森', 'topson', 'curated-zh-community'),
  ('奇迹哥', 'miracle', 'curated-zh-community'),
  ('Miracle', 'miracle', 'curated-zh-community'),
  ('苏跳跳', 'sumail', 'curated-zh-community'),
  ('八师傅', 'xiao8', 'curated-zh-community'),
  ('张宁', 'xiao8', 'curated-zh-community'),
  ('国土', 'lanm', 'curated-zh-community'),
  ('张志成', 'lanm', 'curated-zh-community'),
  ('森哥', 'fy', 'curated-zh-community'),
  ('徐林森', 'fy', 'curated-zh-community'),
  ('超哥', 'somnus-m', 'curated-zh-community'),
  ('路垚', 'somnus-m', 'curated-zh-community'),
  ('Maybe', 'somnus-m', 'curated-zh-community'),
  ('查理斯', 'chalice', 'curated-zh-community'),
  ('B神', 'burning', 'curated-zh-community'),
  ('徐志雷', 'burning', 'curated-zh-community'),
  ('大妈', 'ferrari-430', 'curated-zh-community'),
  ('430', 'ferrari-430', 'curated-zh-community'),
  ('峰哥', 'yyf', 'curated-zh-community'),
  ('姜岑', 'yyf', 'curated-zh-community'),
  ('雕哥', 'zhou', 'curated-zh-community'),
  ('陈尧', 'zhou', 'curated-zh-community'),
  ('胖头鱼', 'chuan', 'curated-zh-community'),
  ('老队长', 'rotk', 'curated-zh-community'),
  ('白帆', 'rotk', 'curated-zh-community'),
  ('鞭子', 'faith-bian', 'curated-zh-community'),
  ('张睿达', 'faith-bian', 'curated-zh-community'),
  ('Bach', 'faith-bian', 'curated-zh-community'),
  ('张懿萍', 'y', 'curated-zh-community'),
  ('Innocence', 'y', 'curated-zh-community'),
  ('护国神翼一号位', 'shadow', 'curated-zh-community'),
  ('褚泽宇', 'shadow', 'curated-zh-community'),
  ('狗哥', 'sansheng', 'curated-zh-community'),
  ('莫言', 'nothingtosay', 'curated-zh-community'),
  ('新疆', 'xinq', 'curated-zh-community'),
  ('赵子星', 'xinq', 'curated-zh-community'),
  ('卡师傅', 'kaka', 'curated-zh-community'),
  ('胡良智', 'kaka', 'curated-zh-community'),
  ('拒绝者', 'paparazi', 'curated-zh-community'),
  ('张成俊', 'paparazi', 'curated-zh-community'),
  ('三冰', 'iceiceice', 'curated-zh-community'),
  ('老东京', 'torontotokyo', 'curated-zh-community'),
  ('RTZ', 'arteezy', 'curated-zh-community'),
  ('二百五', 'aui-2000', 'curated-zh-community');
