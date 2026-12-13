# Pīn infrastructure setup

Pīn uses AWS Amplify Gen 3 for the web app, learner accounts and PostgreSQL. Learners can resume on another device and continue practicing offline on a device that has opened their profile. The auth-free development build still uses the original local store.

## Run the authenticated app locally

Install Node.js 24+, a current AWS CLI with `amplifygen3`, and Docker or Finch. From the repository root:

```sh
npm ci
aws amplifygen3 local run
```

Open the `/apps/web/` path on the dev server and use the Mailpit URL printed by Amplify for verification, password recovery and deletion emails. Amplify applies the files under `migrations/` and supplies the backend origin and publishable key. `npm run dev` on its own opens the local-only build.

The hosted build uses `npm run build:amplify` and writes `build/amplify-site`. Set `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` through Amplify. Use an HTTPS origin for hosted environments. Use the publishable key in browser builds and keep AWS credentials and provider secrets in their respective server or secret stores. [AWS local development](https://docs.aws.amazon.com/amplify/latest/userguide/backend-local.html)

## How progress is stored

The first version syncs a validated practice snapshot per authenticated account. PostgreSQL derives the owner from the user token. Browser roles can call the narrowly scoped read and version-checked save functions. Those roles have no direct write access to the table. Deleting the identity cascades to the cloud progress row.

Each account has a separate IndexedDB store. The app saves locally before syncing, persists in-flight writes for safe retries, and offers to copy compatible guest progress into a new account. It retains the guest copy. When both devices change the same cloud version, the first upload succeeds. The other device keeps its edits locally and can export them before choosing the cloud copy in Settings. Automatic merging of divergent histories remains future work.

## Preview acceptance before production

1. Deploy to an isolated Amplify preview environment under the owner's AWS account. Use a separate production backend and verify region availability, connectivity and plan limits before enabling paid resources.
2. Walk through sign-up, verification, sign-in, recovery, sign-out, and the confirmation email for account deletion with two test accounts. Confirm deleted accounts lose cloud data and that another account can’t read or change saved practice.
3. Confirm a second phone resumes the same session. Interrupt a write, continue offline, reconnect and verify the app syncs each confirmed response once. Check conflict handling, compatible guest import, and backup export and restore.
4. Verify sign-in and email delivery from the intended launch networks. Check the browser cache, deployment rollback, accessibility and production feedback flow before opening access. [AWS deployment guide](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-backend.html)

The learner barrier is losing access to a saved learning sequence when changing devices. Cross-device resume and the checks above establish whether the storage and recovery path preserves confirmed work and privacy.

The existing GitHub, audio-provider, domain and optional store work remains part of launch preparation. Verify audio usage rights and the delivery path on the preview build. Keep integration credentials scoped to their environment.

## Phase 5 release process · 13 December 2026

Use [the preview and production checklist](docs/CLOUD_RELEASE.md) for the source deployment, coach stack and post-deploy checks. The coach verifies the Amplify signing keys using a separate Lambda authorizer. The earlier native JWT authorizer instructions are superseded.
