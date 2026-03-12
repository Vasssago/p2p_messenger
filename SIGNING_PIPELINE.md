# Build -> Sign EXE -> Release (free and safe)

This project uses a GitHub Actions pipeline with SignPath code signing.

## Why this is free and safe

- SignPath Foundation provides free Authenticode signing for open-source projects.
- Artifacts are signed with a trusted certificate (not self-signed).
- Signing is performed through a trusted build flow from GitHub Actions.

Important:

- Free trusted certificates are available for OSS projects.
- For private/commercial repositories you usually need a paid code-signing certificate.

## Workflow file

- .github/workflows/build-sign-release.yml

Pipeline stages:

1. Build unsigned EXE on `windows-latest`.
2. Upload unsigned ZIP artifact.
3. Submit signing request to SignPath.
4. Download signed EXE.
5. Publish GitHub Release with signed EXE.

## Required GitHub Secrets

Add these repository secrets:

1. `SIGNPATH_API_TOKEN`
2. `SIGNPATH_ORGANIZATION_ID`
3. `SIGNPATH_PROJECT_SLUG`
4. `SIGNPATH_SIGNING_POLICY_SLUG`

## SignPath setup checklist

1. Create a SignPath account.
2. For OSS, apply to SignPath Foundation.
3. Create a SignPath project and signing policy.
4. Configure artifact configuration root as `<zip-file>`.
5. Install SignPath GitHub App for the repository.
6. Add the secrets listed above to GitHub repository settings.

## How to run release pipeline

1. Push a version tag:

```bash
git tag v0.1.0
git push origin v0.1.0
```

2. GitHub Actions runs:

- Build
- Sign
- Release

3. Signed file appears in GitHub Release assets:

- `p2p_messenger-signed.exe`

## Manual run

You can also run workflow manually via `workflow_dispatch` from GitHub Actions UI.
