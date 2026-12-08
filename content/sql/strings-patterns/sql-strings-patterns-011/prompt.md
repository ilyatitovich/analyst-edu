Treat `users.acquisition_channel` as a label that may contain an underscore. The **channel family** is the substring before the first underscore; if there is no underscore, the family is the whole string.

Count users by channel family.

Return:

- `channel_family`
- `user_count`

Row order does not matter.
