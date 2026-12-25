fn main() {
    println!("cargo:rerun-if-changed=../apps/client-ui/dist/index.html");
    println!("cargo:rerun-if-changed=../apps/client-ui/dist/sw.js");
    println!("cargo:rerun-if-changed=../apps/client-ui/dist/assets");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("android") {
        println!("cargo:rustc-cdylib-link-arg=-Wl,--build-id=sha1");
        println!("cargo:rustc-cdylib-link-arg=-Wl,-z,max-page-size=16384");
    }
    tauri_build::build();
}
