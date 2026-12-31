import { RequestError } from "@octokit/request-error";
import debug from "debug";

import { BranchType, Step, StepFunction } from "@lets-release/config";

import { GITHUB_ARTIFACT_NAME } from "src/constants/GITHUB_ARTIFACT_NAME";
import { ensureGitHubContext } from "src/helpers/ensureGitHubContext";
import { name } from "src/metadata";
import { GitHubOptions } from "src/schemas/GitHubOptions";

export const addChannels: StepFunction<
  Step.addChannels,
  GitHubOptions
> = async (context, options) => {
  const {
    octokit,
    owner,
    repo,
    options: { mainPackageOnly: isMainPackageOnly },
  } = await ensureGitHubContext(context, options);

  const {
    logger,
    options: { prerelease },
    branch,
    package: pkg,
    nextRelease: { tag, notes },
  } = context;

  if (isMainPackageOnly && !pkg.main) {
    logger.warn({
      prefix: `[${pkg.uniqueName}]`,
      message: `Skip as it is not the main package`,
    });

    return;
  }

  const namespace = `${name}:${pkg.uniqueName}`;
  const release = {
    owner,
    repo,
    name: tag,
    prerelease: branch.type === BranchType.prerelease || !!prerelease,
    tag_name: tag,
  };

  debug(namespace)("release object: %O", release);

  try {
    const {
      data: { id: releaseId },
    } = await octokit.request("GET /repos/{owner}/{repo}/releases/tags/{tag}", {
      owner,
      repo,
      tag,
    });

    debug(namespace)(`release release_id: ${releaseId}`);

    const {
      data: { html_url: url },
    } = await octokit.request(
      "PATCH /repos/{owner}/{repo}/releases/{release_id}",
      { ...release, release_id: releaseId },
    );

    logger.log({
      prefix: `[${pkg.uniqueName}]`,
      message: `Updated GitHub release: ${url}`,
    });

    return { name: GITHUB_ARTIFACT_NAME, url, id: releaseId };
  } catch (error) {
    if (error instanceof RequestError && error.status === 404) {
      logger.log({
        prefix: `[${pkg.uniqueName}]`,
        message: `There is no release for tag ${tag}, creating a new one`,
      });

      const {
        data: { html_url: url, id },
      } = await octokit.request("POST /repos/{owner}/{repo}/releases", {
        ...release,
        body: notes,
      });

      logger.log({
        prefix: `[${pkg.uniqueName}]`,
        message: `Published GitHub release: ${url}`,
      });

      return { name: GITHUB_ARTIFACT_NAME, url, id };
    }

    throw error;
  }
};
