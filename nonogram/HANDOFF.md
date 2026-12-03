# 数织求解器交接

- 赛题为 `nonogram-solver-01-run-20261202`。免费参赛，奖池 150 USDC，前 50 名有奖，首奖 30 USDC。北京时间 2026-12-04 20:00（12:00 UTC）截止。决赛题集在截止 10 分钟后生成。[赛题](https://make.fun/bounty/nonogram-solver-01-run-20261202) · [完整要求](https://make.fun/api/competitions/nonogram-solver-01-run-20261202/requirements)
- 协作仓库源码提交为 `4c60fa405a47393a88adbfc73490a80be7769664`。源码为 `nonogram/main.ts`，GitHub 方式使用同目录的 MIT 许可。提交快照需要把 `main.ts` 放在根目录。
- 官方运行环境为 Node 22.23.4、1 CPU、512 MB，整组十题限 60 秒。程序只用 Node 内置模块，通过行列约束传播和概率引导的回溯求解。搜索使用固定的工作量限制和种子。超出搜索预算的题仍写出格式合法的全空网格，通常得 0 分。
- 源码快照上限 1 MiB。该轮开发日志可选。完成于 12 月 3 日的开发会话。此协作仓库早于开赛，请使用开赛后新建的参赛仓库或下文的源码包。

## 验证结果

- 官方 `check` 对独立源码快照给出 **5 通过、0 失败**。日志检查跳过，账户和仓库归属等检查由平台在提交时执行。
- 官方 Docker `grade-local` 得 **1,000,000 / 1,000,000**，10 题均满足线索。两次运行分别用时 8.676 和 10.693 秒，输出字节一致。同样方法评测官方基线得到 **200,000**。本次本地结果 SHA-256 为 `48be793f6954c86ef062e3858a596d0d220656a97df980e652581244b3a0130a`。评测器宿主 Node 版本会影响该摘要，容器内选手版本与官方一致。
- 另外用官方生成器和评分器验证 6 组不同种子，分别解出 **10、10、9、8、10、10** 题，共 **57/60**。将一组较难的大题重复放入四个大题位置后，独立 Node 压力测试在 46.153 秒内写完 10 份输出。决赛有新题集。12 月 3 日查看练习榜时，第 50 名也是满分，作品大小为 1,201 字节。本方案在独立源码快照中计 12,013 字节，同分按大小排序时处于劣势。[练习榜](https://make.fun/api/competitions/nonogram-solver-01-run-20261202/leaderboard?phase=dev&limit=100)

## Muse 审核后用源码包提交

在开赛之后启动的会话中，用 Muse 已连接 make.fun 账户的钱包。以下变量都填绝对路径。`ENTRY` 是尚未创建的新目录，`KEYPAIR` 放在仓库之外。`KIT` 是 [官方开发工具包](https://make.fun/c/nonogram-solver-01-run-20261202/kit) 解包后含有 `kit.json` 的目录。

```bash
set -e
SLUG=nonogram-solver-01-run-20261202
SOURCE=4c60fa405a47393a88adbfc73490a80be7769664
KIT=/path/to/nonogram-solver-01-run-20261202-kit
COLLAB=/path/to/makefun
ENTRY=/path/to/new-nonogram-entry
KEYPAIR=/private/path/to/linked-wallet.json

git -C "$COLLAB" fetch origin codex/nonogram-solver
mkdir "$ENTRY"
(
  cd "$ENTRY"
  node "$KIT/cli/makefun.mjs" init --competition "$SLUG" --license MIT --keypair "$KEYPAIR"
)
cp "$KIT/starter/main.ts" "$ENTRY/main.ts"
git -C "$COLLAB" show "$SOURCE:nonogram/main.ts" > "$ENTRY/main.ts"
git -C "$ENTRY" add main.ts
git -C "$ENTRY" commit -m "Enter deterministic nonogram solver"
COMMIT=$(git -C "$ENTRY" rev-parse HEAD)

node "$KIT/cli/makefun.mjs" check --kit "$KIT" --repo "$ENTRY"
node "$KIT/cli/makefun.mjs" grade-local --kit "$KIT" --bot "$ENTRY" --driver docker

node "$KIT/cli/makefun.mjs" submit --competition "$SLUG" --source "$ENTRY" \
  --commit "$COMMIT" --title "Deterministic nonogram solver" --keypair "$KEYPAIR"
```

`init` 将经官方校验的 drand 锚点写入根提交，并生成 MIT 许可。保留这段历史。提交命令从指定 commit 打 Git 源码包并由钱包签名。提交后用 `node "$KIT/cli/makefun.mjs" status --submission <id>` 核对接收状态与平台评分。

如果走 GitHub，仓库必须公开，创建于 2026-12-02 12:00 UTC 及以后。提交根目录的 `main.ts` 和 `LICENSE`，并按官方要求设置 About（主页指向赛题，topic 含 `makefun`）。如果仓库所有者与 make.fun 账户关联的 GitHub 登录名不同，按要求添加 `.makefun/owner.json` 指向账户已绑定的公开钱包地址。用该新仓库的 URL 和 commit 替换源码包方式的 `--source`。 [GitHub 入口及格式](https://make.fun/api/competitions/nonogram-solver-01-run-20261202/requirements)
