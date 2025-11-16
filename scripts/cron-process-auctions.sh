#!/bin/bash

# Cron job script to process expired auctions
# This should be added to crontab to run every few minutes

cd /home/motorssooq-backend/htdocs/backend.motorssooq.com

# Log the start of processing
echo "$(date): Starting expired auction processing" >> /home/motorssooq-backend/logs/auction-processor.log

# Run the PHP processor
php process_expired_auctions.php >> /home/motorssooq-backend/logs/auction-processor.log 2>&1

# Log completion
echo "$(date): Completed expired auction processing" >> /home/motorssooq-backend/logs/auction-processor.log