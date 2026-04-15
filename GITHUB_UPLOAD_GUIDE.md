# 📤 GitHub Upload Guide - QuizScan Pro

This guide will help you securely upload your QuizScan Pro project to GitHub with privacy and security in mind.

---

## Step 1: Prepare Your Project for GitHub

### 1.1 Review Security Files ✅
Your project already has important security files. Verify they exist:
- **`.gitignore`** - Prevents sensitive files from being committed
- **`.env.example`** - Template for environment variables (shared, no secrets)

### 1.2 Create `.env` Files Locally (Already Done?)
Make sure you have `.env` files in both directories (they should NOT be on Git):
```bash
backend/.env        # Never commit this
frontend/.env.local # Never commit this
```

### 1.3 Double-Check for Sensitive Information ⚠️
Before uploading, ensure the following are NOT in your repository:
- ❌ API keys, tokens, passwords
- ❌ Private credentials
- ❌ Database connection strings with passwords
- ❌ Large node_modules directories
- ❌ Build artifacts

---

## Step 2: Create a GitHub Repository

### 2.1 Create New Repository on GitHub
1. Go to [github.com](https://github.com) and log in
2. Click the **+** icon (top-right) → **New repository**
3. Configure:
   - **Repository name**: `quizscan-pro` (or your preferred name)
   - **Description**: A collaborative real-time quiz platform for teachers and students
   - **Visibility**: Choose **Public** (if open-source) or **Private** (if not ready to share)
   - **Add .gitignore**: Not needed (you already have one)
   - **Add a license**: Select a license (recommended: MIT for open-source)
4. Click **Create repository**

### 2.2 Copy the Repository URL
After creation, GitHub shows you the HTTPS or SSH URL. Choose one:
- **HTTPS**: `https://github.com/your-username/quizscan-pro.git`
- **SSH**: `git@github.com:your-username/quizscan-pro.git`

---

## Step 3: Initialize Git in Your Local Project

### 3.1 Open Terminal/Command Prompt
Navigate to your project root directory:
```bash
cd "path\to\Shardul\Thinkathon Project"
```

### 3.2 Initialize Git Repository
```bash
git init
```

### 3.3 Add All Files
```bash
git add .
```

### 3.4 Create First Commit
```bash
git commit -m "Initial commit: QuizScan Pro - Real-time quiz platform"
```

---

## Step 4: Connect to Remote Repository

### 4.1 Add Remote Origin
Replace `YOUR_REPO_URL` with the URL from Step 2.2:
```bash
git remote add origin YOUR_REPO_URL
```

**Example:**
```bash
git remote add origin https://github.com/your-username/quizscan-pro.git
```

### 4.2 Verify Remote Connection
```bash
git remote -v
```
You should see:
```
origin  https://github.com/your-username/quizscan-pro.git (fetch)
origin  https://github.com/your-username/quizscan-pro.git (push)
```

---

## Step 5: Push Your Code to GitHub

### 5.1 Push First Time
```bash
git branch -M main
git push -u origin main
```

### 5.2 Wait for Upload
The process may take a minute depending on project size.

### 5.3 Verify on GitHub
- Go to your GitHub repository URL
- Confirm all files are uploaded (except `.env` files, `node_modules`, etc.)

---

## Step 6: Handle HTTPS Authentication (If Needed)

### 6.1 For HTTPS URLs
If authentication fails, use one of these methods:

**Option A: Personal Access Token (Recommended)**
1. Go to GitHub Settings → Developer settings → Personal access tokens
2. Create a new token with `repo` scope
3. Use token as password when GitHub prompts:
   ```
   Username: your-username
   Password: your-personal-access-token
   ```

**Option B: SSH Key Setup (More Secure)**
1. Generate SSH key (if you don't have one):
   ```bash
   ssh-keygen -t ed25519 -C "your-email@example.com"
   ```
2. Add public key to GitHub Settings → SSH and GPG keys
3. Use SSH URL for cloning/pushing

---

## Step 7: Add Collaborators (Optional)

### 7.1 Invite Team Members
1. Go to your GitHub repository
2. Click **Settings** → **Collaborators**
3. Click **Add people** and enter usernames of your team members

---

## 🔒 Privacy & Security Checklist

Before making your repository public, verify:

- [ ] `.env` files are NOT committed
- [ ] `.env.example` files ARE present with placeholder values
- [ ] `node_modules/` is in `.gitignore`
- [ ] `uploads/` directory is in `.gitignore`
- [ ] No API keys in comments or code
- [ ] No sensitive information in commit messages
- [ ] `.gitignore` file is present and properly formatted
- [ ] README.md exists and explains the project
- [ ] License is appropriate for your use case

---

## Useful Git Commands for Future Updates

### Commit Changes
```bash
git add .
git commit -m "Your meaningful commit message"
git push origin main
```

### Create Feature Branch
```bash
git checkout -b feature/your-feature-name
git add .
git commit -m "Add: feature description"
git push origin feature/your-feature-name
```
Then create a Pull Request on GitHub.

### Pull Latest Changes
```bash
git pull origin main
```

### Check Git Status
```bash
git status
```

---

## 🆘 Troubleshooting

### Issue: "fatal: remote origin already exists"
**Solution:**
```bash
git remote remove origin
git remote add origin YOUR_REPO_URL
```

### Issue: "Permission denied" when pushing
**Solution:**
- If HTTPS: Check Personal Access Token
- If SSH: Verify SSH key is added to GitHub

### Issue: Large files being rejected
**Solution:**
- Check `.gitignore` is properly excluding `node_modules/` and `uploads/`
- Run `git rm --cached node_modules/` to untrack them
- Commit and push again

---

## 📚 Next Steps

1. ✅ **Continue Development** - Use Git for version control
2. ✅ **Add CI/CD** - GitHub Actions for automated testing
3. ✅ **Setup Deployment** - Use Render (backend) & Vercel (frontend)
4. ✅ **Create Issues** - For bug tracking and feature requests
5. ✅ **Enable Discussions** - For community collaboration

---

## 🔗 Helpful Resources

- [GitHub Documentation](https://docs.github.com)
- [Git Basics](https://git-scm.com/book/en/v2/Getting-Started-Git-Basics)
- [GitHub SSH Setup](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)

Happy coding! 🚀
