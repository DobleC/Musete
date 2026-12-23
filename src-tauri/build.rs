fn main() {
    println!("cargo:rerun-if-changed=../apps/client-ui/dist/index.html");
    println!("cargo:rerun-if-changed=../apps/client-ui/dist/sw.js");
    println!("cargo:rerun-if-changed=../apps/client-ui/dist/assets");
    tauri_build::build();
}
