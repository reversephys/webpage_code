#!/bin/sh
# Daily maintenance, run from cron inside the container (see Dockerfile crontab):
#   1. pull the data repo (/app) AND the code sub-repo (/app/code) from GitHub
#   2. rebuild + reload the Next.js app if either changed (or the last deploy failed)
#   3. back up Contents/ and the PocketBase DB to the data repo
#
# Notes:
# - The build must run in /app/code (that is where package.json lives); the data
#   repo root /app has no package.json.
# - /app and /app/code are owned by the host user, not the container's root, so
#   they must be whitelisted as safe.directory or every git command fails with
#   "dubious ownership".
# - The remotes are git@github.com:... (SSH), so the image needs openssh-client.
# - The image is node:22-alpine (busybox), which has no `shasum`. Dependency
#   changes are detected with git instead, and `npm ls` catches a node_modules
#   that is out of sync for any other reason (e.g. an install that failed before).
# - A failed install or build must not take the site down. `next build` empties
#   .next before it starts, so the live build is copied aside first and put back
#   if the build fails, and pm2 is reloaded only after a successful build.
#   A failed deploy leaves $DEPLOY_FAILED behind so the next run retries it even
#   when nothing new was pushed.

# Route all git network operations through ssh with host-key auto-accept.
export GIT_SSH_COMMAND="ssh -o StrictHostKeyChecking=accept-new"

git config --global user.name "Docker Auto Backup"
git config --global user.email "docker@physicallab.com"
git config --global --add safe.directory /app
git config --global --add safe.directory /app/code
git config --global --add safe.directory /app/Contents

DEPLOY_FAILED=/app/code/.deploy-failed
NEXT_BACKUP=/tmp/next-previous

NEED_BUILD=0
NEED_INSTALL=0

# ==========================================
# Task 1a: Update data repo (/app)
# ==========================================
cd /app
git fetch origin main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
    echo "$(date): Data repo updates found. Pulling..."
    if git pull origin main; then
        NEED_BUILD=1
    fi
fi

# ==========================================
# Task 1b: Update code sub-repo (/app/code)
# ==========================================
cd /app/code
git fetch origin main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
    echo "$(date): Code repo updates found. Resetting to origin/main..."
    OLD_HEAD=$(git rev-parse HEAD)
    # This is a deploy target: mirror origin exactly. reset --hard (rather than
    # pull) avoids merge failures from any local drift, e.g. file-mode changes.
    git reset --hard origin/main
    if ! git diff --quiet "$OLD_HEAD" HEAD -- package.json package-lock.json; then
        echo "$(date): package.json / package-lock.json changed."
        NEED_INSTALL=1
    fi
    NEED_BUILD=1
fi

if [ -f "$DEPLOY_FAILED" ]; then
    echo "$(date): Previous deploy failed ($(cat "$DEPLOY_FAILED")). Retrying..."
    NEED_BUILD=1
fi

# ==========================================
# Rebuild + reload if either repo changed
# ==========================================
# Returns non-zero on failure, leaving the running app on its current build.
deploy() {
    cd /app/code

    if [ "$NEED_INSTALL" = "0" ] && ! npm ls --depth=0 >/dev/null 2>&1; then
        echo "$(date): node_modules does not match package.json."
        NEED_INSTALL=1
    fi
    if [ "$NEED_INSTALL" = "1" ]; then
        echo "$(date): Running npm install..."
        # NODE_ENV=production would skip devDependencies, which the build needs
        # (typescript, tailwindcss); install them like the Dockerfile does.
        if ! npm install --include=dev; then
            echo "$(date): npm install FAILED."
            return 1
        fi
        # npm may rewrite these files; keep the deploy checkout identical to origin.
        git checkout -- package.json package-lock.json
    fi

    # Keep the live build (minus the large, reusable cache) to restore on failure.
    rm -rf "$NEXT_BACKUP"
    if [ -f .next/BUILD_ID ]; then
        mkdir -p "$NEXT_BACKUP"
        find .next -mindepth 1 -maxdepth 1 ! -name cache -exec cp -a {} "$NEXT_BACKUP"/ \;
    fi

    echo "$(date): Running npm run build..."
    if ! npm run build; then
        echo "$(date): npm run build FAILED."
        if [ -f "$NEXT_BACKUP/BUILD_ID" ]; then
            echo "$(date): Restoring the previous build; the running app keeps serving it."
            find .next -mindepth 1 -maxdepth 1 ! -name cache -exec rm -rf {} \;
            cp -a "$NEXT_BACKUP"/. .next/
        fi
        return 1
    fi

    echo "$(date): Reloading app (pm2)..."
    pm2 reload nextjs
}

if [ "$NEED_BUILD" = "1" ]; then
    if deploy; then
        rm -f "$DEPLOY_FAILED"
        echo "$(date): Deploy succeeded ($(git -C /app/code rev-parse --short HEAD))."
    else
        echo "$(date) $(git -C /app/code rev-parse --short HEAD)" > "$DEPLOY_FAILED"
        echo "$(date): Deploy FAILED, app NOT reloaded. It will be retried on the next run."
    fi
    rm -rf "$NEXT_BACKUP"
else
    echo "$(date): No updates found."
fi

# ==========================================
# Task 2: Auto Backup Contents + PocketBase DB
# ==========================================
echo "$(date): Starting Contents backup..."
cd /app

git add Contents/ pb_data/data.db
# Only commit when Contents/ or data.db were actually staged (--cached ignores the
# unstaged code/ submodule-pointer drift left by Task 1b's reset).
if ! git diff-index --cached --quiet HEAD; then
    git commit -m "Auto backup: $(date)"
    git push origin main
    echo "$(date): Contents backup pushed successfully."
else
    echo "$(date): No changes in Contents to backup."
fi
