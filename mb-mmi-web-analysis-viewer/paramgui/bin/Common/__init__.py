def has_design(job_type, design_enabled):
    if job_type is None:
        return False

    return True if job_type in ("Matching", "Trainable D2DB") else design_enabled


def use_custom_design(job_type, design):
    return has_design(job_type, design.enabled) and design.designType == "Custom"
