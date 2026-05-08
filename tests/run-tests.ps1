Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Push-Location (Join-Path $PSScriptRoot "..")
try {
  node tests/run-tests.mjs @args
}
finally {
  Pop-Location
}
