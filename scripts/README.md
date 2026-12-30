# Changing a link and deploying

## Change a link

On GitHub: **Actions > change link > Run workflow**. Pick the link, paste the new address, press the button.

The run refuses the address if it is not `https`, is not on an allowed site, or does not answer. It also tries
every page the site adds to that address, such as `/releases`. If all is well, it saves the change, deploys it,
checks the live site and goes back to the last good version if anything is wrong.

The same change on your own machine, without the deploy:

```sh
npm run link -- list
npm run link -- set go-rest-api https://github.com/kefyusuf/new-name
```

## Use a link on a page

`links.json` holds the addresses. Pages use the name:

| Write | Get |
| --- | --- |
| `[the code](link:go-rest-api)` | the address, with your text |
| `[](link:go-rest-api)` | the address, shown as text |
| `[releases](link:go-rest-api/releases)` | a page below the address |

A name that is not in the list stops the build. To add a link, add it to `links.json` and to the list in
`.github/workflows/change-link.yml`. Addresses inside code blocks are plain text and do not follow the list; the
tool names the ones that still show the old address.

## Deploy

A push to `main` deploys. The steps are in `.github/workflows/publish.yml` and the rules in
[standards/deploy.md](../standards/deploy.md).

| Result | Meaning |
| --- | --- |
| `live` | The new version is live and every file matches |
| `refused` | A check failed before the deploy; the live site did not change |
| `rolled-back` | The live check failed; the last good version is live again |
| `needs-owner` | Going back failed too; look at the site now |

Each run keeps a `release-record`. A run that did not end as `live` fails, so GitHub notifies the person who
started it, if their notifications allow that.

After an ordinary push that was rolled back, `main` still holds the bad version. Fix or revert it before the
next push. A link change removes itself from `main`.

**Drill:** Actions > deploy > Run workflow, with *drill* ticked. It deploys the current version, treats the live check
as failed and puts the last good version back.
