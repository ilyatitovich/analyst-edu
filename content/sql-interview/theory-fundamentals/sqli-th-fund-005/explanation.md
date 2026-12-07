Filtering a right-side column in WHERE removes rows where that column is NULL (the unmatched left rows), so you lose the outer-join behavior. Put right-side predicates in the ON clause instead.
