import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createConnection } from "node:net";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

function loadLocalEnv() {
  const envPath = resolve(root, ".env.local");
  const out = {};
  if (!existsSync(envPath)) return out;
  for (const raw of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    out[key] = val;
  }
  return out;
}

function parseFrpcToml(tomlPath) {
  const text = readFileSync(tomlPath, "utf8");
  const get = (key) => {
    const re = new RegExp(`^\\s*${key.replace(".", "\\.")}\\s*=\\s*(.+)$`, "m");
    const m = text.match(re);
    if (!m) return undefined;
    return m[1].trim().replace(/^["']|["']$/g, "");
  };
  return {
    serverAddr: get("serverAddr"),
    serverPort: Number(get("serverPort") || 7000),
    authMethod: get("auth.method"),
    authToken: get("auth.token"),
  };
}

const localEnv = loadLocalEnv();
const args = process.argv.slice(2);

const frpDir = process.env.FRP_DIR || localEnv.FRP_DIR || "";
let host = process.env.FRP_HOST || localEnv.FRP_HOST || "";
let port = Number(process.env.FRP_PORT || localEnv.FRP_PORT || "6063");

const devClient = args.includes("--dev-client");
const positional = args.filter((arg) => arg !== "--dev-client");

if (positional.length === 1) {
  if (/^\d+$/.test(positional[0])) {
    port = Number(positional[0]);
  } else {
    host = positional[0];
  }
} else if (positional.length >= 2) {
  host = positional[0];
  port = Number(positional[1]);
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`无效端口: ${port}`);
  process.exit(1);
}

let frpcChild = null;
let tempConfigPath = null;
let frpcConfig = null;

if (frpDir) {
  const frpcExe = join(frpDir, process.platform === "win32" ? "frpc.exe" : "frpc");
  const baseToml = join(frpDir, "frpc.toml");
  if (!existsSync(frpcExe) || !existsSync(baseToml)) {
    console.error(`找不到 frpc 可执行文件或 frpc.toml：${frpDir}`);
    process.exit(1);
  }
  const base = parseFrpcToml(baseToml);
  if (!host && base.serverAddr) host = base.serverAddr;
  if (!base.serverAddr) {
    console.error(`无法从 ${baseToml} 解析 serverAddr`);
    process.exit(1);
  }

  const lines = [
    `serverAddr = "${base.serverAddr}"`,
    `serverPort = ${base.serverPort}`,
  ];
  if (base.authMethod) lines.push(`auth.method = "${base.authMethod}"`);
  if (base.authToken) lines.push(`auth.token = "${base.authToken}"`);
  lines.push(
    "",
    "[[proxies]]",
    `name = "mht-expo-${port}-${process.pid}"`,
    `type = "tcp"`,
    `localIP = "127.0.0.1"`,
    `localPort = ${port}`,
    `remotePort = ${port}`,
    `transport.useCompression = true`,
    "",
  );

  tempConfigPath = join(tmpdir(), `mht-frpc-${port}-${process.pid}.toml`);
  writeFileSync(tempConfigPath, lines.join("\n"), "utf8");
  frpcConfig = { frpcExe, serverAddr: base.serverAddr };
}

if (!host) {
  console.error(
    "未配置外网主机地址。请在项目根目录 .env.local 中设置 FRP_DIR / FRP_HOST，或执行：npm run mobile:frp -- <host> <port>",
  );
  process.exit(1);
}

console.log(`[Expo] Starting Metro at exp://${host}:${port}`);

const mobileDir = resolve(root, "apps/mobile");
const expoChild = spawn(
  process.platform === "win32" ? "npm.cmd" : "npm",
  [
    "exec",
    "--",
    "expo",
    "start",
    "--port",
    String(port),
    ...(devClient ? ["--dev-client"] : []),
  ],
  {
    cwd: mobileDir,
    env: {
      ...process.env,
      REACT_NATIVE_PACKAGER_HOSTNAME: host,
      FRP_GZIP_BUNDLE: "1",
    },
    stdio: "inherit",
    shell: process.platform === "win32",
  },
);

let cleanedUp = false;

function waitForLocalPort(targetPort) {
  return new Promise((resolveReady) => {
    let settled = false;
    const probe = () => {
      if (settled || cleanedUp) return;
      const socket = createConnection({ host: "127.0.0.1", port: targetPort });
      socket.once("connect", () => {
        settled = true;
        socket.destroy();
        resolveReady(true);
      });
      socket.once("error", () => {
        socket.destroy();
        setTimeout(probe, 500);
      });
    };
    probe();
  });
}

if (frpcConfig) {
  console.log(`[FRP] Waiting for Metro on 127.0.0.1:${port}...`);
  void waitForLocalPort(port).then((ok) => {
    if (!ok || cleanedUp) return;
    console.log(
      `[FRP] Metro ready, starting tunnel 127.0.0.1:${port} -> ${frpcConfig.serverAddr}:${port}`,
    );
    frpcChild = spawn(frpcConfig.frpcExe, ["-c", tempConfigPath], {
      stdio: ["ignore", "pipe", "pipe"],
    });

    const forwardLog = (chunk) => {
      const text = chunk.toString("utf8").trim();
      if (!text) return;
      for (const line of text.split(/\r?\n/)) {
        console.log(`[FRP] ${line}`);
      }
    };
    frpcChild.stdout?.on("data", forwardLog);
    frpcChild.stderr?.on("data", forwardLog);
    frpcChild.on("exit", (code) => {
      if (code && code !== 0) {
        console.error(
          `[FRP] 隧道异常退出（code=${code}），请检查端口 ${port} 是否被占用或服务器是否放行。`,
        );
      }
    });
  });
}

function cleanup() {
  if (cleanedUp) return;
  cleanedUp = true;
  if (frpcChild && !frpcChild.killed) {
    try {
      frpcChild.kill();
    } catch {
      /* ignore */
    }
  }
  if (tempConfigPath && existsSync(tempConfigPath)) {
    try {
      unlinkSync(tempConfigPath);
    } catch {
      /* ignore */
    }
  }
}

process.on("SIGINT", () => {
  cleanup();
  process.exit(0);
});
process.on("SIGTERM", () => {
  cleanup();
  process.exit(0);
});
process.on("exit", cleanup);

expoChild.on("exit", (code) => {
  cleanup();
  process.exit(code ?? 0);
});
