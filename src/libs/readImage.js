export function readImage(file) {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
            reject(new Error("Choose an image up to 5 MB."));
            return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Unable to read the selected image."));
        reader.readAsDataURL(file);
    });
}
