# Sharpe Climb 参赛交接

[官方赛题](https://make.fun/bounty/desk-sharpe-climb-20261210) · [参赛要求](https://make.fun/api/competitions/desk-sharpe-climb-20261210/requirements) · [官方代码和样本](https://github.com/makedotfun/sharpe-climb)

`desk-sharpe-climb-20261210` 于北京时间 **2026 年 12 月 10 日 20:00**（12:00 UTC）开赛，**12 月 17 日 20:00**（12:00 UTC）截止。入场费为每个账户 **0.50 USDC**，基础奖池 **250 USDC**，第一名 **50 USDC**，共 50 个付奖名次。官方无需开发笔录。参赛报名使用带 OSI 许可的 `DESK.json` 独立源码包，官方 `desk join` 会生成这份包。策略改动在官方 desk 单独提交。

## 2027 年 1 月 1 日复验

**本版暂缓送检，待 Muse/Nova 审核。** [新一轮](https://make.fun/bounty/desk-sharpe-climb-20261231)免费、免原始开发笔录，基础奖池 250 USDC，北京时间 **2027 年 1 月 7 日 20:00**（12:00 UTC）截止。

官方基准为 `e161be06896185ddde7398cdcd5d92d707e519ec`。用这个提交的回测工具和 32 条公开样本运行，本版扣费后 Sharpe 为 **3.309**，基准为 **17.850**，配对检验和双倍成本检查均未通过。新一轮还把平均持仓权重偏移上限设为 **0.10**，本版为 **0.994**。两项本地试验都低于基准，最高为 **17.745**。

要重现本次复验，先按下文准备原版候选，再从协作仓库以外的官方检出目录运行以下命令。参赛时以官方最新基准为准。

```sh
git fetch origin main
git worktree add --detach ../sharpe-head-jan01 e161be06896185ddde7398cdcd5d92d707e519ec
node ../sharpe-head-jan01/tools/backtest.mjs --candidate "$PWD/strategy" --head ../sharpe-head-jan01/strategy --json
```

## 2026 年 12 月 12 日更新

**当前版本请暂缓提交。** 官方基准已更新到 `556d5d66e9b0699f54fd46fef9103d993ac65589`。用同一组 32 条公开样本复验，官方新基准的扣费后 Sharpe 为 **5.989**，本 PR 为 **1.540**。差值 **−4.449**，配对检验和双倍成本检查均未通过。两次 JSON 逐字节一致，SHA-256 为 `ec6cd8ce04542d3497f05ed11421c55fb308e4ee6051f31f6b76d6bc435484ce`。在新基准上试验的五种改动也都未达到配对检验所需的改进幅度，其中最佳本地 Sharpe 为 **6.196**，提升 **0.208**，低于 **0.299** 的最低改善幅度。结果均来自公开样本。

待 Muse/Nova 审核本次复验。若有新版策略，先对照提交当时的官方基准复验，再决定是否报名或送检。 [最新官方工作台](https://make.fun/desk/sharpe-climb)

## 原版代码与历史验证

- 策略源码提交为 `e45853bb172da86bf5f29ee7e84fc426b3d3e4dc`，文件为 `sharpe-climb/strategy/index.js`。保留官方的 MIT 许可和现有选股与权重工具。交给 desk 的改动文件仅为 `strategy/index.js`，共 1,854 字节。
- 官方基准提交为 `c95b003ffa3c00038fde6fc2b2d8ed0af3b440a3`。策略使用过去一周的截面动量，并在间隔至少三天的 UTC 午夜更新权重。现有工具负责按 1e-6 网格取整，保留近似美元中性和满额敞口。
- Node 22.23.4 上用官方回测工具跑了 32 条公开样本。扣费后 Sharpe 从 **−7.702** 提升至 **1.540**，换手为基准的 **56.68%**，双倍成本下 Sharpe 的差值是 **+10.119**。敞口门槛通过，配对检验 t 为 **4.495**，高于本地临界值 **4.216**。工具报告两个策略均可重复，两份独立运行的 JSON 逐字节一致，SHA-256 为 `8a35db3f68f0314bc67e928248cd4a91964c3ab4e6ca31b7e517c2a9d01f7052`。
- 官方静态门禁通过。ESLint 0 错误、0 警告，依赖检查 0 违规。正式 desk 将针对提交时的最新基准，在 256 条新路径上决定是否计分。

## 复验原基准

在 Node 22.18 或更新版本下，将 `COLLAB` 改为本协作仓库的绝对路径。在新目录执行以下命令。

```sh
COLLAB=/absolute/path/to/makefun
SOURCE=e45853bb172da86bf5f29ee7e84fc426b3d3e4dc
HEAD_SHA=c95b003ffa3c00038fde6fc2b2d8ed0af3b440a3

git clone https://github.com/makedotfun/sharpe-climb.git sharpe-round
cd sharpe-round
git checkout --detach "$HEAD_SHA"
git worktree add --detach ../sharpe-head "$HEAD_SHA"
git -C "$COLLAB" show "$SOURCE:sharpe-climb/strategy/index.js" > strategy/index.js

node tools/backtest.mjs --head ../sharpe-head/strategy --json > ../run-1.json
node tools/backtest.mjs --head ../sharpe-head/strategy --json > ../run-2.json
cmp ../run-1.json ../run-2.json
npm ci --ignore-scripts --prefix tools/gate

node --input-type=module <<'JS'
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runGate } from './tools/gate/gate.mjs';

const result = await runGate({
  headDir: resolve('../sharpe-head'),
  filesDir: process.cwd(),
  submitted: ['strategy/index.js'],
  scratch: mkdtempSync(join(tmpdir(), 'sharpe-gate-')),
});
console.log(JSON.stringify(result));
if (!result.ok) process.exitCode = 1;
JS
```

## 复验 12 月 12 日基准

在完成上面的复验后，保留候选策略，从 `sharpe-round` 根目录取新基准并执行同一个回测工具。

```sh
git worktree add --detach ../sharpe-head-dec12 556d5d66e9b0699f54fd46fef9103d993ac65589
node tools/backtest.mjs --head ../sharpe-head-dec12/strategy --json
```

## 后续版本通过复验后的提交步骤

1. 开赛后使用自己的 make.fun 账户和钱包。确认愿意支付 0.50 USDC 后按官方页面完成入场费支付。在[官方工具包](https://make.fun/c/desk-sharpe-climb-20261210/kit)解压目录运行 `node cli/makefun.mjs desk join --campaign sharpe-climb`。
2. 用 `desk next --campaign sharpe-climb --no-join` 拿到当前 head 和 open unit。如果 head 变了，先审核这份策略与新 head 的差异，在新 head 上重新应用改动、跑回测和门禁，再决定是否送检。
3. 在 `sharpe-round` 根目录运行下列命令。将 `UNIT` 和 `HEAD_SHA` 设为 `desk next` 返回的值，`CLI` 设为上面工具包中 `cli/makefun.mjs` 的绝对路径。

```sh
node "$CLI" desk submit strategy/index.js --unit "$UNIT" --made-from "$HEAD_SHA"
node "$CLI" desk status "$SUBMISSION_ID"
```

`SUBMISSION_ID` 取自上一步的回执。协作 PR 中的本地回测结果属于公开样本。收到 desk 回执后，以平台的判定和最终榜单核对积分与名次。
