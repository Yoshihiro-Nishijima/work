import { Slide, type SlideProps } from "@mui/material";

export const SlideTransition = (props: SlideProps): JSX.Element => {
	return (
		<Slide {...props} direction="up">
			{props.children}
		</Slide>
	);
};
