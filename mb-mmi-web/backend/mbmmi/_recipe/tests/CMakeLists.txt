include(FetchContent)

FetchContent_Declare(
  Catch2
  GIT_REPOSITORY https://github.com/catchorg/Catch2.git
  GIT_TAG        v3.8.0
)

FetchContent_MakeAvailable(Catch2)

add_executable(test-recipe
  test_iaip.cpp
  test_idp.cpp
  test_idw.cpp
  test_mfov.cpp
  test_sfov.cpp
)
target_link_libraries(test-recipe PRIVATE recipe)
target_link_libraries(test-recipe PRIVATE Catch2::Catch2WithMain)
