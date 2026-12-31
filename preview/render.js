'use strict';

const fs = require('fs');
const hljs = require('highlight.js');
const ext = require('../public/lib/grammar.js');

hljs.registerLanguage('bash', h => ext.extendBash(require('highlight.js/lib/languages/bash')(h)));
hljs.registerLanguage('dockerfile', h => ext.extendDockerfile(require('highlight.js/lib/languages/dockerfile')(h)));
hljs.registerAliases(['env', 'dotenv', 'conf'], { languageName: 'ini' });

const samples = [
	['bash', 'bash', `# open a shell inside the app container
cloudron exec --app forum.example.com

# fix permissions after restoring files
chown -R cloudron:cloudron /app/data
gosu cloudron:cloudron php /app/code/occ maintenance:mode --off

mysql -h "\${CLOUDRON_MYSQL_HOST}" -u "\${CLOUDRON_MYSQL_USERNAME}" \\
      -p"\${CLOUDRON_MYSQL_PASSWORD}" "\${CLOUDRON_MYSQL_DATABASE}"

# on the server
cd /home/yellowtent/appsdata/
tail -f /home/yellowtent/platformdata/logs/box.log
sudo cloudron-support --troubleshoot
systemctl status box && journalctl -u box --since "1 hour ago" | grep -i error
docker ps --filter "label=appId=e6bb147e" --format "{{.Names}}"`],
	['dockerfile', 'dockerfile', `FROM cloudron/base:6.0.1@sha256:0123abcd

RUN mkdir -p /app/code /app/pkg
WORKDIR /app/code

# renovate: datasource=github-releases depName=go-gitea/gitea
ARG GITEA_VERSION=1.24.6
RUN curl -L https://dl.gitea.com/gitea/\${GITEA_VERSION}/gitea-\${GITEA_VERSION}-linux-amd64 -o /app/code/gitea \\
    && chmod +x /app/code/gitea

COPY start.sh /app/pkg/
CMD [ "/app/pkg/start.sh" ]`],
	['javascript', 'js', `const express = require('express');

const app = express();
const port = process.env.PORT || 3000;

app.get('/healthcheck', async (req, res) => {
	const ok = await db.ping();
	res.status(ok ? 200 : 503).json({ ok, uptime: process.uptime() });
});

app.listen(port, () => console.log(\`listening on \${port}\`));`],
	['python', 'python', `import os
import psycopg2

def connect():
    """Connect using the Cloudron postgresql addon."""
    return psycopg2.connect(
        host=os.environ["CLOUDRON_POSTGRESQL_HOST"],
        port=int(os.environ.get("CLOUDRON_POSTGRESQL_PORT", 5432)),
        dbname=os.environ["CLOUDRON_POSTGRESQL_DATABASE"],
    )

if __name__ == "__main__":
    print(connect().server_version)`],
	['sql', 'sql', `-- find the largest tables
SELECT table_name,
       ROUND((data_length + index_length) / 1024 / 1024, 1) AS size_mb
FROM information_schema.tables
WHERE table_schema = DATABASE()
ORDER BY size_mb DESC
LIMIT 10;

UPDATE users SET active = TRUE WHERE email LIKE '%@example.com';`],
	['json', 'json', `{
  "id": "io.example.forum",
  "title": "Forum",
  "version": "1.4.2",
  "healthCheckPath": "/",
  "httpPort": 8000,
  "addons": {
    "localstorage": {},
    "postgresql": {},
    "sendmail": { "optional": true }
  },
  "memoryLimit": 536870912
}`],
	['yaml', 'yaml', `services:
  app:
    image: ghcr.io/example/app:2.3.1
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - PORT=3000
    volumes:
      - ./data:/app/data
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s   # keep it short`],
	['env', 'env', `# /app/data/env.sh overrides
APP_URL=https://forum.example.com
MAIL_FROM=noreply@example.com
WORKER_COUNT=4
DEBUG=false`],
	['conf', 'conf', `; /app/pkg/supervisor/app.conf
[program:app]
command=/usr/local/bin/gosu cloudron:cloudron node /app/code/server.js
autostart=true
autorestart=true
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0`],
	['plaintext', 'none', `Quote from the release notes:
The backup job now retries 3 times and requires the
mount to be ready before it starts. If and when it fails,
check the logs and require a manual run.`],
];

const render = (code, lang) => hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;

const blocks = samples.map(([lang, label, code]) => {
	const html = render(code, lang);
	const pre = `<pre class="markdown-highlight"><code class="hljs language-${lang}">${html}</code></pre>`;
	return { lang, label, pre };
});

const beforeSrc = samples[0][2];
const plain = (() => { for (const k of Object.keys(require.cache)) if (k.includes('highlight.js')) delete require.cache[k]; return require('highlight.js'); })();
const before = plain.highlight(beforeSrc, { language: 'bash' }).value;
const prose = samples[samples.length - 1][2];
const proseAuto = plain.highlightAuto(prose);

const data = {
	blocks,
	before: `<pre class="cmp"><code class="hljs language-bash">${before}</code></pre>`,
	proseAuto: `<pre class="cmp"><code class="hljs">${proseAuto.value}</code></pre>`,
	proseAutoLang: proseAuto.language,
	themeCss: fs.readFileSync('scss/cloudron-codehighlighter.scss', 'utf8'),
	a11y: fs.readFileSync('node_modules/highlight.js/styles/a11y-light.css', 'utf8')
		.replace(/\.hljs/g, '.cmp .hljs').replace(/\/\*[\s\S]*?\*\//g, ''),
	extJs: fs.readFileSync('public/lib/grammar.js', 'utf8'),
	tools: ext.TOOLS,
};
fs.writeFileSync('preview/render.json', JSON.stringify(data));
console.log('auto-detected prose as', proseAuto.language, 'blocks', blocks.length);
