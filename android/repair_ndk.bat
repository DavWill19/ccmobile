@echo off
set "JAVA_HOME=C:\Users\DavidWIlliams\.jdks\corretto-1.8.0_412"
set "PATH=%JAVA_HOME%\bin;%PATH%"
java -version
call "C:\Users\DavidWIlliams\AppData\Local\Android\Sdk\tools\bin\sdkmanager.bat" --uninstall "ndk;27.1.12297006"
echo y | call "C:\Users\DavidWIlliams\AppData\Local\Android\Sdk\tools\bin\sdkmanager.bat" "ndk;27.1.12297006"
