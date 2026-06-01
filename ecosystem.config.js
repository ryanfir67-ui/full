module.exports = {
  apps: [
    {
      name: 'speedtest-internet',
      script: 'server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        MAX_UPLOAD_MB: 100
      }
    }
  ]
};
