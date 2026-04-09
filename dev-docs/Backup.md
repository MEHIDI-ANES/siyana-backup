# Siyana CMMS Backup and Restore Guide

This document provides instructions for backing up and restoring your Siyana CMMS system using the provided utility scripts. The utilities are available for both Windows and Linux operating systems.

## Prerequisites

- Docker and Docker Compose installed and running
- Siyana CMMS system up and running
- Administrative access to your system

## Windows Instructions

### Setup

1. Save the [siyana-backup.ps1](../scripts/backup/siyana-backup.ps1) script to your Siyana CMMS project directory
2. Open PowerShell as Administrator
3. Navigate to your Siyana CMMS project directory:
   ```powershell
   cd C:\path\to\your\siyana\project
   ```
4. Ensure script execution is allowed:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
   ```

### Creating a Backup

To create a complete backup of your Siyana CMMS system:

```powershell
.\siyana-backup.ps1 backup
```

The script will:
1. Check if Docker is running
2. Back up the PostgreSQL database
3. Back up the MinIO file storage
4. Create a ZIP archive in the `siyana_backups` directory

#### Optional Parameters

To skip backing up the database:
```powershell
.\siyana-backup.ps1 backup -SkipDb
```

To skip backing up the files:
```powershell
.\siyana-backup.ps1 backup -SkipFiles
```

### Restoring from a Backup
Ensure the backend container is stopped.
To restore your Siyana CMMS system from a backup:

```powershell
.\siyana-backup.ps1 restore .\siyana_backups\siyana_backup_YYYYMMDD_HHMMSS.zip
```

Replace `YYYYMMDD_HHMMSS` with the timestamp of your backup file.

#### Optional Parameters

To skip restoring the database:
```powershell
.\siyana-backup.ps1 restore .\siyana_backups\siyana_backup_YYYYMMDD_HHMMSS.zip -SkipDb
```

To skip restoring the files:
```powershell
.\siyana-backup.ps1 restore .\siyana_backups\siyana_backup_YYYYMMDD_HHMMSS.zip -SkipFiles
```

## Linux Instructions

### Setup

1. Save the [siyana-backup.sh](../scripts/backup/siyana-backup.sh) script to your Siyana CMMS project directory
2. Open a terminal
3. Navigate to your Siyana CMMS project directory:
   ```bash
   cd /path/to/your/siyana/project
   ```
4. Make the script executable:
   ```bash
   chmod +x siyana-backup.sh
   ```

### Creating a Backup

To create a complete backup of your Siyana CMMS system:

```bash
./siyana-backup.sh backup
```

The script will:
1. Check if Docker is running
2. Back up the PostgresSQL database
3. Back up the MinIO file storage
4. Create a tar.gz archive in the `siyana_backups` directory

#### Optional Parameters

To skip backing up the database:
```bash
./siyana-backup.sh backup --skip-db
```

To skip backing up the files:
```bash
./siyana-backup.sh backup --skip-files
```

### Restoring from a Backup
Ensure the backend container is stopped.
To restore your Siyana CMMS system from a backup:

```bash
./siyana-backup.sh restore ./siyana_backups/siyana_backup_YYYYMMDD_HHMMSS.tar.gz
```

Replace `YYYYMMDD_HHMMSS` with the timestamp of your backup file.

#### Optional Parameters

To skip restoring the database:
```bash
./siyana-backup.sh restore ./siyana_backups/siyana_backup_YYYYMMDD_HHMMSS.tar.gz --skip-db
```

To skip restoring the files:
```bash
./siyana-backup.sh restore ./siyana_backups/siyana_backup_YYYYMMDD_HHMMSS.tar.gz --skip-files
```

## Environment Configuration

Both scripts automatically read credentials from a `.env` file in the same directory. If your Siyana CMMS uses custom credentials, make sure your `.env` file contains the following variables:

```
POSTGRES_USER=your_postgres_username
POSTGRES_PWD=your_postgres_password
MINIO_USER=your_minio_username
MINIO_PASSWORD=your_minio_password
```

If the `.env` file is not present, the scripts will use default credentials:

## Important Notes

1. **Database Restoration**: When restoring a database, the script renames your current database to `siyana_old` before creating a new `siyana` database with the backup data. This allows for recovery if the restore process fails.

2. **Confirmation Prompts**: The restore operation will prompt for confirmation before overwriting your database or files.

3. **Backup Directory**: All backups are stored in an `siyana_backups` directory created in the same location as the script.

4. **Network Configuration**: The scripts assume your Docker Compose network is named `siyana-cmms_default`. If your setup uses a different network name, you'll need to modify the scripts accordingly.

## Troubleshooting

### Docker Not Running

If you receive an error about Docker not running, ensure Docker Desktop (Windows) or Docker service (Linux) is started:

- Windows: Open Docker Desktop application
- Linux: Run `sudo systemctl start docker`

### Container Not Found

If you see errors about containers not being found, ensure your Siyana CMMS environment is running:

```bash
docker-compose ps  # Check if containers are running
docker-compose up -d  # Start containers if needed
```

### Permission Denied (Linux)

If you encounter permission errors on Linux, make sure the script is executable:

```bash
chmod +x siyana-backup.sh
```

### Network Issues

If the script cannot connect to containers, verify your Docker network configuration:

```bash
docker network ls
```

If your Siyana CMMS network is not named `siyana-cmms_default`, you'll need to update the network name in the scripts.