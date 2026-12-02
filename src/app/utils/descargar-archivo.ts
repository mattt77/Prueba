export function descargarArchivo(texto: string, nombre: string, tipo: string) {
  descargarBlob(new Blob([texto], { type: tipo }), nombre);
}

export function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
