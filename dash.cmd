@echo off
rem Builds the dashboard from the configured vault, then opens it in the default browser.
node "%~dp0dashboard\build.js" %* && start "" "%~dp0dashboard\index.html"
