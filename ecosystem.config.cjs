module.exports = {
  apps: [
    {
      name: 'dev-motorssooq-dashboard',
      script: 'npm',
      args: 'run dev',
      cwd: '/home/dev-motorssooq-dashboard',
      env: {
        PORT: 49160,
        NODE_ENV: 'development'
      },
      watch: false,
      autorestart: true,
      max_restarts: 5,
      error_file: '/home/dev-motorssooq-dashboard/logs/pm2-error.log',
      out_file: '/home/dev-motorssooq-dashboard/logs/pm2-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm Z'
    }
  ]
};
