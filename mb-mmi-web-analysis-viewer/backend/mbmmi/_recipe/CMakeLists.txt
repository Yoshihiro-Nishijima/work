add_compile_options(-Wall -Wextra)

if (${CMAKE_BUILD_TYPE} STREQUAL Debug)
  add_subdirectory(tests)
endif()

add_library(recipe OBJECT
  errors.h
  iaip.cpp
  iaip.h
  idp.cpp
  idp.h
  idw.cpp
  idw.h
  mfov.cpp
  mfov.h
  recipe.cpp
  recipe.h
  sfov.cpp
  sfov.h
  utils.h
)
set_target_properties(recipe PROPERTIES POSITION_INDEPENDENT_CODE YES)
target_include_directories(recipe PUBLIC .)

nanobind_add_module(_recipe pyext.cpp)
target_link_libraries(_recipe PRIVATE recipe)
set_target_properties(
  _recipe PROPERTIES
  LIBRARY_OUTPUT_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}/..)
