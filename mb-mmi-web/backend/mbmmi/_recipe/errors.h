#pragma once

#include <cstring>
#include <exception>
#include <filesystem>

namespace mb {

class file_error final : public std::exception {
public:
  [[nodiscard]] explicit file_error(const std::filesystem::path& path,
                                    const std::string_view what,
                                    const int err_no)
      : what_(std::move(std::string(what)
                            .append(": ")
                            .append(std::strerror(err_no))
                            .append(": [")
                            .append(path) += ']')),
        path_(path) {}

  [[nodiscard]] explicit file_error(const std::filesystem::path& path,
                                    const std::string_view what,
                                    const std::exception& source)
      : what_(std::move(std::string(what)
                            .append(": ")
                            .append(source.what())
                            .append(": [")
                            .append(path) += ']')),
        path_(path) {}

  [[nodiscard]] const char* what() const noexcept override {
    return what_.c_str();
  }

  [[nodiscard]] const std::filesystem::path& path() const noexcept {
    return path_;
  }

private:
  std::string what_;
  std::filesystem::path path_;
};

} // namespace mb
