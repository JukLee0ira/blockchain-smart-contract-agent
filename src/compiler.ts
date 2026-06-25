import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { spawn } from "node:child_process";

export type TestTarget = "all" | "unit" | "security" | "review" | "skill" | "profile" | "integration";

export interface CommandResult {
  command: string;
  exitCode: number | null;
  output: string;
  timedOut: boolean;
}

export interface CompileAndTestResult {
  projectPath: string;
  compile: CommandResult;
  test?: CommandResult;
}

export function resolveWorkspaceProjectPath(workspaceRoot: string | undefined, projectPath: string): string {
  if (!workspaceRoot) {
    throw new Error("WORKSPACE_ROOT must be configured before compile and test can run.");
  }

  const root = resolve(workspaceRoot);
  const candidate = resolve(root, projectPath);
  if (candidate !== root && !candidate.startsWith(`${root}${sep}`)) {
    throw new Error("project_path must stay inside WORKSPACE_ROOT.");
  }
  if (!existsSync(candidate)) {
    throw new Error("project_path does not exist. Create or select the target project first.");
  }

  return candidate;
}

export async function compileAndTest(
  projectPath: string,
  testTarget: TestTarget,
  timeoutMs: number
): Promise<CompileAndTestResult> {
  const compile = await runNpmScript(projectPath, "build", timeoutMs);
  if (compile.exitCode !== 0) {
    return { projectPath, compile };
  }

  const script = testTarget === "all" ? "test" : `test:${testTarget}`;
  return { projectPath, compile, test: await runNpmScript(projectPath, script, timeoutMs) };
}

export async function runNpmScript(projectPath: string, script: string, timeoutMs: number): Promise<CommandResult> {
  const command = process.platform === "win32" ? "npm.cmd" : "npm";

  return new Promise((resolveResult, reject) => {
    const child = spawn(command, ["run", script], {
      cwd: projectPath,
      shell: false,
      windowsHide: true,
    });
    let output = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => { output = appendOutput(output, chunk.toString()); });
    child.stderr.on("data", (chunk: Buffer) => { output = appendOutput(output, chunk.toString()); });
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(new Error(`Unable to start ${command}: ${error.message}`));
    });
    child.once("close", (exitCode) => {
      clearTimeout(timer);
      resolveResult({ command: `${command} run ${script}`, exitCode, output, timedOut });
    });
  });
}

function appendOutput(current: string, next: string): string {
  const combined = `${current}${next}`;
  return combined.length > 16_000 ? combined.slice(-16_000) : combined;
}
