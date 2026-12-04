# 数织求解器交接

- 赛题 `nonogram-solver-01-run-20261202` 免费参赛，奖池 150 USDC，前 50 名有奖，首奖 30 USDC。北京时间 **2026-12-04 20:00**（12:00 UTC）截止，决赛题集在截止 10 分钟后生成。[赛题](https://make.fun/bounty/nonogram-solver-01-run-20261202) · [完整要求](https://make.fun/api/competitions/nonogram-solver-01-run-20261202/requirements)
- 源码与打包脚本提交为 `c26e2ebc43cfae61d35d6a440822b2c8d6110932`，分别位于 `nonogram/main.ts` 和 `nonogram/pack.mjs`。脚本将可审查的源码完整压入一个 `main.ts`，运行时只用 Node 内置模块。GitHub 提交方式使用同目录的 `LICENSE`。
- 官方环境为 Node 22.23.4、1 CPU、512 MB、无网络，整组十题限 60 秒，源码快照限 1 MiB。求解器先为每题分配搜索机会，再用整套共享的固定工作量预算轮转重试。搜索耗尽的题仍写出格式合法的全空网格，通常得 0 分。
- 此轮开发日志可选。协作仓库创建早于开赛，请使用开赛后新建的参赛仓库或下文的源码包。

## 已验证结果

- 压缩版在官方 Docker 练习集解出 **10/10**，得 **1,000,000**，官方基线在同一练习集得 **200,000**。两次分别用时 **9.172、9.835 秒**，输出字节一致。官方 `check` **5 项通过、0 项失败**，账户及仓库资格由平台提交时检查。
- 压缩后的 `main.ts` 为 **5,334 字节**，加 kit 的 MIT 许可合计 **6,399 字节**。该测试快照的计分大小是 **5,341 字节**，前版是 12,013。用源码包提交时，锚点和生成的许可会影响最终计分大小。核查时练习榜第 50 名满分且为 536 字节，同分按大小排序有劣势。[练习榜](https://make.fun/api/competitions/nonogram-solver-01-run-20261202/leaderboard?phase=dev&limit=100)
- 额外六组用官方生成器与评分器核对，共解出 **57/60**，与前版相同。将同一道较难大题重复放入四个大题位置，独立 Node 压力测试在 **30.395 秒**内写完十份输出，前版为 46.153 秒。最终评分使用新的题集。
- 压缩入口 SHA-256 为 `390b7b77ec74e02cbc66872820864192eacbd38db510ce810ea5e7ea238392f8`。本地评测结果 SHA-256 为 `6b1f290b6d8a3ea5b1c0183692c7d1e5e1fc18c5c5bb1ea0556c38446722f5be`，评测器宿主版本可能改变结果摘要。

## Muse 审核后提交源码包

使用 Muse 已连接 make.fun 的钱包。在开赛后启动的会话里运行。下面变量均为绝对路径。`ENTRY` 指向尚未创建的目录，`KEYPAIR` 文件保存在仓库外。`KIT` 是 [官方开发工具包](https://make.fun/c/nonogram-solver-01-run-20261202/kit) 解包后含 `kit.json` 的目录。

```bash
set -e
SLUG=nonogram-solver-01-run-20261202
SOURCE=c26e2ebc43cfae61d35d6a440822b2c8d6110932
KIT=/path/to/nonogram-solver-01-run-20261202-kit
COLLAB=/path/to/makefun
ENTRY=/path/to/new-nonogram-entry
KEYPAIR=/private/path/to/linked-wallet.json

git -C "$COLLAB" fetch origin codex/nonogram-solver
PACK_DIR=$(mktemp -d)
git -C "$COLLAB" archive "$SOURCE" nonogram | tar -x -C "$PACK_DIR"
mkdir "$ENTRY"
(
  cd "$ENTRY"
  node "$KIT/cli/makefun.mjs" init --competition "$SLUG" --license MIT --keypair "$KEYPAIR"
)
cp "$KIT/starter/main.ts" "$ENTRY/main.ts"
node "$PACK_DIR/nonogram/pack.mjs" > "$ENTRY/main.ts"
git -C "$ENTRY" add main.ts
git -C "$ENTRY" commit -m "Enter deterministic nonogram solver"
COMMIT=$(git -C "$ENTRY" rev-parse HEAD)

node "$KIT/cli/makefun.mjs" check --kit "$KIT" --repo "$ENTRY"
node "$KIT/cli/makefun.mjs" grade-local --kit "$KIT" --bot "$ENTRY" --driver docker

node "$KIT/cli/makefun.mjs" submit --competition "$SLUG" --source "$ENTRY" \
  --commit "$COMMIT" --title "Deterministic nonogram solver" --keypair "$KEYPAIR"
```

`init` 在空目录建立带 drand 锚点的根提交并生成 MIT 许可。保留这段历史。提交命令从指定 commit 打 Git 源码包并由钱包签名。使用 `node "$KIT/cli/makefun.mjs" status --submission <id>` 核对接收和平台评分。此轮采用 `Force_Last`，重交前先核对该账户已有的记录。

如果走 GitHub，则使用 2026-12-02 12:00 UTC 及以后创建的公开仓库，提交压缩后的根目录 `main.ts` 和原样的 MIT 许可。设置仓库 About（主页为赛题，topic 含 `makefun`）。若 GitHub 所有者与 make.fun 关联登录名不同，按官方要求添加 `.makefun/owner.json`。在上述提交命令中把 `--source "$ENTRY"` 换成 `--repo-url` 加新仓库的 URL，并使用该仓库的完整 commit SHA。[GitHub 入口及格式](https://make.fun/api/competitions/nonogram-solver-01-run-20261202/requirements)
