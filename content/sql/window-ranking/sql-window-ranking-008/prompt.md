Count users for each `(acquisition_channel, country)` pair. Within each channel, number the countries by user count, highest first, using `ROW_NUMBER()` (break ties by `country` alphabetically), and keep the top 3 per channel.

Return columns `acquisition_channel`, `country`, `user_count`, and `country_rank`. Row order does not matter.
