# Unsupervised learning basics

Unsupervised methods find structure **without labels**. Treat outputs as exploratory until they drive a decision or predict something useful.

## PCA

Principal components are orthogonal directions of maximum variance. **Standardize** when units differ. Interpret loadings with domain knowledge.

## Clustering

- **K-means** minimizes within-cluster sum of squares for a chosen k.
- **Hierarchical** clustering builds a dendrogram you can cut at multiple resolutions.
- Scale matters: a dominant high-variance feature can dictate every cluster.
- Mixed categorical + numeric data needs careful distances — naive Euclidean often fails.

Choose k with quantitative scores **and** actionability. Prefer supervised models when you already have a clear labeled target.

Further reading: *Practical Statistics for Data Scientists*, Chapter 7.
