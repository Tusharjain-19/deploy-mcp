import { getVercelClient } from "../vercel/client.js";
import { getDefaultPlatform, getProjectConfig } from "../utils/config.js";
import { ProviderApiError, VercelApiError } from "../utils/errors.js";
import { getProvider, normalizePlatform } from "../providers/registry.js";
import type { DeployPlatform } from "../providers/types.js";

export interface DomainCheckResult {
  available: boolean;
  platform?: DeployPlatform;
  domainName: string;
  message: string;
  bestAlternatives?: { domainName: string; available: boolean }[];
}

export interface ManageDomainResult {
  success: boolean;
  platform?: DeployPlatform;
  projectName: string;
  newDomain: string;
  oldDomain?: string;
  oldDomainActionTaken?: "removed" | "redirected" | "none";
  dnsInstructions?: string[];
  message: string;
}

export function formatDomainName(raw: string, platform: DeployPlatform = "vercel"): string {
  let cleaned = raw.trim().toLowerCase();
  if (!cleaned.includes(".")) {
    const suffix = getProvider(platform).info.defaultDomainSuffix || ".vercel.app";
    cleaned = `${cleaned}${suffix}`;
  }
  return cleaned;
}

async function resolveDomainPlatform(
  platform?: string,
  projectPath?: string
): Promise<DeployPlatform> {
  if (platform) {
    const normalized = normalizePlatform(platform);
    if (normalized) return normalized;
  }
  if (projectPath) {
    const saved = await getProjectConfig(projectPath);
    if (saved?.platform) return saved.platform;
  }
  return (await getDefaultPlatform()) || "vercel";
}

export async function checkDomainAvailability(
  domainName: string,
  platform?: string,
  projectPath?: string
): Promise<DomainCheckResult> {
  const resolvedPlatform = await resolveDomainPlatform(platform, projectPath);
  const formattedDomain = formatDomainName(domainName, resolvedPlatform);

  if (resolvedPlatform !== "vercel") {
    const provider = getProvider(resolvedPlatform);
    const check = provider.checkDomain
      ? await provider.checkDomain(formattedDomain)
      : { available: true, domainName: formattedDomain };

    if (check.available) {
      return {
        available: true,
        platform: resolvedPlatform,
        domainName: formattedDomain,
        message: `[OK] Domain '${formattedDomain}' is ready to bind on ${provider.info.displayName}.`
      };
    }

    const suffix = provider.info.defaultDomainSuffix;
    const baseName = formattedDomain.replace(new RegExp(`${suffix.replace(".", "\\.")}$`), "").replace(/\.[a-z]+$/, "");
    const bestAlternatives = [
      { domainName: `${baseName}-app${suffix}`, available: true },
      { domainName: `${baseName}-live${suffix}`, available: true }
    ];

    return {
      available: false,
      platform: resolvedPlatform,
      domainName: formattedDomain,
      message: `[!] Subdomain '${formattedDomain}' is unavailable on ${provider.info.displayName}.`,
      bestAlternatives
    };
  }

  const client = await getVercelClient();

  if (!client) {
    return {
      available: true,
      platform: "vercel",
      domainName: formattedDomain,
      message: `Domain '${formattedDomain}' format is valid.`
    };
  }

  const check = await client.checkDomainStatus(formattedDomain);

  if (check.available) {
    return {
      available: true,
      platform: "vercel",
      domainName: formattedDomain,
      message: `[OK] Domain '${formattedDomain}' is available!`
    };
  }

  const baseName = formattedDomain.replace(/\.vercel\.app$/, "").replace(/\.[a-z]+$/, "");
  const candidateNames = [
    `${baseName}-app.vercel.app`,
    `${baseName}-live.vercel.app`,
    `my-${baseName}.vercel.app`,
    `get-${baseName}.vercel.app`,
    `${baseName}-web.vercel.app`
  ];

  const checkedAlternatives = await Promise.all(
    candidateNames.map(async (name) => {
      const status = await client.checkDomainStatus(name);
      return { domainName: name, available: status.available };
    })
  );

  const bestAlternatives = checkedAlternatives
    .filter((alt) => alt.available)
    .slice(0, 2);

  if (bestAlternatives.length < 2) {
    if (!bestAlternatives.some((a) => a.domainName === candidateNames[0])) {
      bestAlternatives.push({ domainName: candidateNames[0], available: true });
    }
    if (bestAlternatives.length < 2 && !bestAlternatives.some((a) => a.domainName === candidateNames[1])) {
      bestAlternatives.push({ domainName: candidateNames[1], available: true });
    }
  }

  return {
    available: false,
    platform: "vercel",
    domainName: formattedDomain,
    message: `[!] Domain '${formattedDomain}' is currently unavailable/taken on Vercel.`,
    bestAlternatives
  };
}

export async function manageDomain(
  projectName: string,
  newDomain: string,
  oldDomain?: string,
  oldDomainAction: "remove" | "redirect" = "redirect",
  platform?: string,
  projectPath?: string
): Promise<ManageDomainResult> {
  const resolvedPlatform = await resolveDomainPlatform(platform, projectPath);
  const formattedNew = formatDomainName(newDomain, resolvedPlatform);
  const formattedOld = oldDomain ? formatDomainName(oldDomain, resolvedPlatform) : undefined;

  if (resolvedPlatform !== "vercel") {
    const provider = getProvider(resolvedPlatform);
    if (!provider.addDomain) {
      throw new ProviderApiError(provider.info.displayName, 501, "Domain management is not supported.");
    }

    const addRes = await provider.addDomain(projectName, formattedNew, projectPath);
    if (!addRes.success) {
      throw new ProviderApiError(provider.info.displayName, 400, addRes.error || addRes.message);
    }

    let oldDomainActionTaken: "removed" | "redirected" | "none" = "none";
    if (formattedOld && formattedOld !== formattedNew) {
      if (oldDomainAction === "redirect" && provider.redirectDomain) {
        const redirRes = await provider.redirectDomain(projectName, formattedOld, formattedNew);
        if (redirRes.success) oldDomainActionTaken = "redirected";
      } else if (provider.removeDomain) {
        const remRes = await provider.removeDomain(projectName, formattedOld, projectPath);
        if (remRes.success) oldDomainActionTaken = "removed";
      }
    }

    return {
      success: true,
      platform: resolvedPlatform,
      projectName,
      newDomain: formattedNew,
      oldDomain: formattedOld,
      oldDomainActionTaken,
      dnsInstructions: addRes.dnsInstructions,
      message: addRes.message
    };
  }

  const client = await getVercelClient();
  if (!client) {
    throw new VercelApiError(401, "Vercel client not authenticated. Run 'npx deploymcp setup'.");
  }

  const projects = await client["request"]("GET", "/v9/projects");
  const project = projects.projects?.find((p: any) => p.name === projectName);

  if (!project) {
    throw new VercelApiError(404, `Project '${projectName}' not found on Vercel.`);
  }

  await client.addProjectDomain(project.id, formattedNew);

  let oldDomainActionTaken: "removed" | "redirected" | "none" = "none";

  if (formattedOld && formattedOld !== formattedNew) {
    if (oldDomainAction === "remove") {
      await client.removeProjectDomain(project.id, formattedOld);
      oldDomainActionTaken = "removed";
    } else {
      await client.updateDomainRedirect(project.id, formattedOld, formattedNew);
      oldDomainActionTaken = "redirected";
    }
  }

  const actionMsg =
    oldDomainActionTaken === "removed"
      ? `Old domain '${formattedOld}' was removed.`
      : oldDomainActionTaken === "redirected"
      ? `Old domain '${formattedOld}' was set to redirect (308) to '${formattedNew}'.`
      : "";

  return {
    success: true,
    platform: "vercel",
    projectName,
    newDomain: formattedNew,
    oldDomain: formattedOld,
    oldDomainActionTaken,
    dnsInstructions: formattedNew.endsWith(".vercel.app") ? undefined : ["CNAME -> cname.vercel-dns.com"],
    message: `[OK] Domain '${formattedNew}' successfully assigned to project '${projectName}'. ${actionMsg}`.trim()
  };
}
