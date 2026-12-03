#pragma once

#include "iaip.h"
#include "idp.h"
#include "idw.h"
#include "mfov.h"
#include "sfov.h"

namespace mb {

class HOSTRecipe final {
public:
  using IAIPMap = std::map<unsigned short, iaip::IAIP>;

  [[nodiscard]] HOSTRecipe(idw::IDW idw, idp::IDP idp,
                           std::map<unsigned short, iaip::IAIP> iaips,
                           mfov::Location mfov_location,
                           sfov::Offsets sfov_offsets) noexcept
      : idw_(std::move(idw)), idp_(std::move(idp)), iaips_(std::move(iaips)),
        mfov_location_(std::move(mfov_location)),
        sfov_offsets_(std::move(sfov_offsets)) {}
  [[nodiscard]] HOSTRecipe(HOSTRecipe&& other) noexcept = default;

  HOSTRecipe(const HOSTRecipe& other) = delete;
  HOSTRecipe& operator=(const HOSTRecipe& other) = delete;
  HOSTRecipe& operator=(HOSTRecipe&& other) noexcept = delete;

  [[nodiscard]] const idw::IDW& idw() const { return idw_; }
  [[nodiscard]] const idp::IDP& idp() const { return idp_; }
  [[nodiscard]] const IAIPMap& iaips() const { return iaips_; }
  [[nodiscard]] const mfov::Location& mfov_location() const {
    return mfov_location_;
  }
  [[nodiscard]] const sfov::Offsets& sfov_offsets() const {
    return sfov_offsets_;
  }

private:
  idw::IDW idw_;
  idp::IDP idp_;
  IAIPMap iaips_;
  mfov::Location mfov_location_;
  sfov::Offsets sfov_offsets_;
};

[[nodiscard]] HOSTRecipe
load_host_recipe(const std::filesystem::path& tool_data,
                 std::string_view class_, std::string_view idw,
                 std::string_view idp);

} // namespace mb
