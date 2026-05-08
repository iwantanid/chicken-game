@echo off
setlocal
pushd "%~dp0\.."
node tests\run-tests.mjs %*
set EXIT_CODE=%ERRORLEVEL%
popd
exit /b %EXIT_CODE%
