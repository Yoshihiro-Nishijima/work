#pragma once

#include <charconv>

namespace mb {

[[nodiscard]] inline std::string_view ltrim(std::string_view s) noexcept {
  const auto first = s.find_first_not_of(" \t\n\r\f\v");

  if (first == std::string::npos) {
    return {};
  }

  s.remove_prefix(first);

  return {s.begin(), s.size()};
}

[[nodiscard]] inline std::string_view rtrim(std::string_view s) noexcept {
  const auto last = s.find_last_not_of(" \t\n\r\f\v");

  if (last == std::string::npos) {
    return {};
  }

  s.remove_suffix(s.size() - last - 1);

  return {s.begin(), s.size()};
}

[[nodiscard]] inline std::string_view trim(const std::string_view s) noexcept {
  return rtrim(ltrim(s));
}

template <typename T>
std::from_chars_result from_string_view(const std::string_view sv, T& value,
                                        const int base = 10) noexcept {
  return std::from_chars(sv.begin(), sv.end(), value, base);
}

inline std::from_chars_result from_string_view(
    const std::string_view sv, double& value,
    const std::chars_format fmt = std::chars_format::general) noexcept {
  return std::from_chars(sv.begin(), sv.end(), value, fmt);
}

} // namespace mb
