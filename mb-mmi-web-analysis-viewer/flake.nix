{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
  };

  outputs =
    { nixpkgs, ... }:
      let
        system = "x86_64-linux";
        pkgs = nixpkgs.legacyPackages.${system};
      in
      {
        devShells.${system}.default = pkgs.mkShell {
          name = "mb-mmi-web";

          packages = [
            pkgs.clang-tools
            pkgs.gobject-introspection
            pkgs.gtk3
            pkgs.nodejs
            pkgs.pkg-config
            pkgs.pnpm
            pkgs.python313
            pkgs.uv
          ];
        };
      };
}
