# Release Process

## Quick release

`main` is protected, so the version bump goes through a pull request and the tag is pushed after the merge.

```bash
git switch -c release/x.y.z
npm version x.y.z --no-git-tag-version   # updates package.json and package-lock.json
git commit -am "chore(release): vx.y.z"
# open the pull request, wait for CI, merge

git switch main && git pull
git tag -a vx.y.z -m "vx.y.z"
git push origin vx.y.z
```

Pushing the tag triggers the `release.yml` workflow, which:

1. Lints, type-checks and tests
2. Validates that the tag matches `package.json`
3. Builds `cli.mjs` and writes `cli.mjs.sha256`
4. Publishes to npm with provenance
5. Creates the GitHub Release with both assets, using `.github/release-stable.md` or `.github/release-beta.md`

## npm authentication

Publishing uses [trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC). There is no npm token in the repository. The package settings on npmjs.com trust this exact combination:

- GitHub Actions, organization `tvdev-cli`, repository `tvdev-cli`
- workflow file `release.yml`
- no environment

Renaming the workflow file or adding an `environment:` to the publish job breaks publishing until the trusted publisher is updated. The publish job needs `id-token: write` and npm 11.5.1 or newer.

## Pre-releases (beta)

Follow the same steps with a version such as `2.1.0-beta.0`. Beta releases publish to npm with `--tag beta` and are marked as pre-release on GitHub.

## Platform CLI dependencies

| Platform | Required tools |
|---|---|
| LG webOS | `npm install -g @webosose/ares-cli` |
| Samsung Tizen | Tizen Studio (tizen + sdb) |
| Amazon Fire TV | `adb` (Android Platform Tools) + `inputd-cli` + `LoggingCtl` |
| Android TV | Android SDK (`adb`, `gradle`, `avdmanager`, `emulator`) |
