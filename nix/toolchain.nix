# `sdk` is the projects-sdk source. bun.lock makes its toolchain Bun and Node; Expo CLI and Metro
# need the real Node.
{ pkgs, sdk }:
import "${sdk}/lib/toolchain.nix" {
  inherit pkgs;
  root = ../.;
  realNode = true;
}
