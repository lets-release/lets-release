import GitHost from "hosted-git-info";

import { getUrlProtocol } from "src/helpers/getUrlProtocol";

export function normalizeGitUrl(url: string) {
  const info = GitHost.fromUrl(url, { noGitPlus: true });

  if (info?.getDefaultRepresentation() === "shortcut") {
    // Expand shorthand URLs (such as `owner/repo` or `gitlab:owner/repo`)
    return info.https() ?? url;
  }

  const protocol = getUrlProtocol(url);

  if (protocol?.includes("http")) {
    // Replace `git+https` and `git+http` with `https` or `http`
    return url.replace(protocol, () =>
      protocol.includes("https") ? "https:" : "http:",
    );
  }

  return url;
}
