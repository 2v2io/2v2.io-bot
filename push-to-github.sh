#!/bin/bash

# Replace with your GitHub repository URL
REPO_URL="https://github.com/YOUR_USERNAME/YOUR_REPO.git"

git init
git remote remove origin 2>/dev/null
git remote add origin $REPO_URL
git add .
git commit -m "Update project"
git branch -M main
git push -u origin main
