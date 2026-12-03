//#include <stdio.h>

int ai_preprocess_training_D2AI(
    int mode, const char* file_sem_image, const char* file_design,
    const char* file_matching_result, const void* ail_crt, int kernel_size,
    int shade_num, const char* crtbrt_model, short crtbrt_area, short crtbrt_th,
    const char* file_output_image, const char* file_fill_image,
    const char* output_dir, int* num_div) {
  //  printf("mode: %d\n"
  //         "file_sem_image: %s\n"
  //         "file_design: %s\n"
  //         "file_matching_result: %s\n"
  //         "ail_crt: %p\n"
  //         "kernel_size: %d\n"
  //         "shade_num: %d\n"
  //         "crtbrt_model: %s\n"
  //         "crtbrt_area: %d\n"
  //         "crtbrt_th: %d\n"
  //         "file_output_image: %s\n"
  //         "file_fill_image: %s\n"
  //         "output_dir: %s\n",
  //         mode, file_sem_image, file_design, file_matching_result, ail_crt,
  //         kernel_size, shade_num, crtbrt_model, crtbrt_area, crtbrt_th,
  //         file_output_image, file_fill_image, output_dir);

  if (num_div) {
    *num_div = 1;
  }

  return 0;
}

int ai_preprocess_training_D2D(int mode, const char* file_sem_image,
                               int clip_limit, int block_size, int sigma_color,
                               int sigma_space, double zoom_ratio,
                               const char* file_output_image) {
  //  printf("mode: %d\n"
  //         "file_sem_image: %s\n"
  //         "clip_limit: %d\n"
  //         "block_size: %d\n"
  //         "sigma_color: %d\n"
  //         "sigma_space: %d\n"
  //         "zoom_ratio: %f\n"
  //         "file_output_image: %s\n",
  //         mode, file_sem_image, clip_limit, block_size, sigma_color,
  //         sigma_space, zoom_ratio, file_output_image);

  return 0;
}
