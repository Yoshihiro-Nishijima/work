cmake_minimum_required(VERSION 3.16.3)
project(backend)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_EXTENSIONS NO)
add_compile_options(-march=x86-64-v3)

find_package(Python 3.13 COMPONENTS Interpreter Development.Module REQUIRED)

if (NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
  set(CMAKE_BUILD_TYPE Release CACHE STRING "Choose the type of build." FORCE)
  set_property(CACHE CMAKE_BUILD_TYPE PROPERTY STRINGS "Debug" "Release" "MinSizeRel" "RelWithDebInfo")
endif()

# Detect the installed nanobind package and import it into CMake
execute_process(
  COMMAND "${Python_EXECUTABLE}" -m nanobind --cmake_dir
  OUTPUT_STRIP_TRAILING_WHITESPACE OUTPUT_VARIABLE NB_DIR)
list(APPEND CMAKE_PREFIX_PATH "${NB_DIR}")
find_package(nanobind CONFIG REQUIRED)

nanobind_add_module(_ail LTO aiapp/mb_lib/_preprocessing.cpp)
target_compile_options(_ail PRIVATE -Wall -Wextra)
set_target_properties(
  _ail PROPERTIES
  LIBRARY_OUTPUT_DIRECTORY ${CMAKE_SOURCE_DIR}/aiapp/mb_lib/_preprocessing)

add_library(ADR SHARED tests/adr.c)

if (${CMAKE_BUILD_TYPE} STREQUAL Debug)
  target_link_libraries(_ail PRIVATE ADR)
else()
  add_dependencies(_ail ADR)
  target_link_libraries(_ail PRIVATE -L. libADR.so)
  target_link_options(_ail PRIVATE -Wl,-rpath=${CMAKE_SOURCE_DIR}/build)
endif()

nanobind_add_module(_watch LTO ddsapp/_watch.cpp)
set_target_properties(
  _watch PROPERTIES
  LIBRARY_OUTPUT_DIRECTORY ${CMAKE_SOURCE_DIR}/ddsapp)

add_subdirectory(mbmmi/_recipe)
