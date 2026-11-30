; Trình cài đặt Giám sát Tapo (Inno Setup 6)
; Build: ISCC /DAppVersion=1.0.0 installer\GiamSatTapo.iss
#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif
#define AppName "Giám sát Tapo"
#define AppExe "GiamSatTapo.exe"

[Setup]
AppId={{7E2B6C1A-4F7D-4C1B-9B8E-3A5D2F6C9E10}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher=GiamSatTapo
DefaultDirName={autopf}\GiamSatTapo
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
; Cho phép cài cho riêng người dùng hiện tại nếu không có quyền quản trị
PrivilegesRequired=admin
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=..\dist
OutputBaseFilename=GiamSatTapo-Setup-{#AppVersion}
SetupIconFile=..\assets\icon.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName={#AppName}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes

[Languages]
Name: "vi"; MessagesFile: "Vietnamese.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[CustomMessages]
vi.StartupTask=Tự chạy khi khởi động Windows
vi.StartupGroup=Tuỳ chọn khác:
en.StartupTask=Start automatically with Windows
en.StartupGroup=Other options:

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
Name: "startup"; Description: "{cm:StartupTask}"; GroupDescription: "{cm:StartupGroup}"; Flags: unchecked

[Files]
Source: "..\dist\GiamSatTapo\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExe}"
Name: "{autoprograms}\Gỡ cài đặt {#AppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; Tasks: desktopicon
Name: "{userstartup}\{#AppName}"; Filename: "{app}\{#AppExe}"; Tasks: startup

[Run]
Filename: "{app}\{#AppExe}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}"
